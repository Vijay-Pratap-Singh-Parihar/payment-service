import { v4 as uuidv4 } from 'uuid';
import { PaymentRepositoryPort } from '../../../domain/payment/payment.repository.port';
import { PaymentGatewayPort } from '../../../domain/payment/payment-gateway.port';
import { Payment } from '../../../domain/payment/payment.entity';
import { EventPublisherPort } from '../../../domain/messaging/event-publisher.port';
import { KafkaTopics, TOPIC_CONFIGS, getPartitionForPayment } from '../../../infrastructure/messaging/kafka-topics.config';
import { PaymentEventFactory } from '../../../infrastructure/messaging/payment-event-factory';
import {
  METRIC_PAYMENTS_FAILED_TOTAL,
  METRIC_PAYMENTS_PROCESSED_TOTAL,
  METRIC_PAYMENTS_SUCCEEDED_TOTAL,
  inc,
} from '../../../infrastructure/metrics/metrics';
import { ConflictError, ServiceUnavailableError, ValidationError } from '../../../shared/errors/app-error';
import { Logger } from '../../../shared/logging/logger';

interface ChargePaymentInput {
  tripId: string;
  riderId: string;
  driverId?: string;
  amount: number;
  currency: string;
  paymentMethodId?: string;
  idempotencyKey?: string;
  metadata?: Record<string, unknown>;
}

export class ChargePaymentUseCase {
  constructor(
    private readonly repository: PaymentRepositoryPort,
    private readonly gateway: PaymentGatewayPort,
    private readonly eventPublisher?: EventPublisherPort
  ) {}

  async execute(input: ChargePaymentInput, correlationId?: string): Promise<Payment> {
    this.validateInput(input);

    if (input.idempotencyKey) {
      const existing = await this.repository.findByIdempotencyKey(input.idempotencyKey);
      if (existing) {
        Logger.info('Idempotent payment hit, returning existing record', correlationId, {
          paymentId: existing.id,
          idempotencyKey: input.idempotencyKey,
          status: existing.status,
        });
        return existing;
      }
    }

    const payment = Payment.create({
      id: uuidv4(),
      tripId: input.tripId,
      riderId: input.riderId,
      driverId: input.driverId,
      amount: input.amount,
      currency: input.currency,
      paymentMethodId: input.paymentMethodId,
      idempotencyKey: input.idempotencyKey,
      metadata: input.metadata,
      provider: this.gateway.name(),
    });

    payment.markProcessing();
    await this.repository.save(payment);
    inc(METRIC_PAYMENTS_PROCESSED_TOTAL, 1);

    try {
      const response = await this.gateway.charge({
        amount: payment.amount,
        currency: payment.currency,
        paymentMethodId: payment.paymentMethodId,
        idempotencyKey: payment.idempotencyKey,
        metadata: payment.metadata,
        riderId: payment.riderId,
        tripId: payment.tripId,
      });

      if (response.success) {
        payment.markSucceeded(response.transactionId);
        payment.updateProvider(response.provider || this.gateway.name());
        await this.repository.update(payment);
        inc(METRIC_PAYMENTS_SUCCEEDED_TOTAL, 1);
        this.publishEvents(payment, correlationId);
        Logger.info('Payment processed successfully', correlationId, {
          paymentId: payment.id,
          tripId: payment.tripId,
          riderId: payment.riderId,
        });
        return payment;
      }

      payment.markFailed(response.failureReason || 'payment_failed');
      await this.repository.update(payment);
      inc(METRIC_PAYMENTS_FAILED_TOTAL, 1);
      this.publishFailure(payment, correlationId);
      Logger.warn('Payment failed', correlationId, {
        paymentId: payment.id,
        reason: response.failureReason,
      });
      throw new ServiceUnavailableError('Payment failed. Please try again with a different method.');
    } catch (error) {
      if (error instanceof ServiceUnavailableError) {
        throw error;
      }

      Logger.error('Payment processing threw unexpected error', correlationId, { error: String(error) });
      payment.markFailed('gateway_error');
      await this.repository.update(payment);
      inc(METRIC_PAYMENTS_FAILED_TOTAL, 1);
      this.publishFailure(payment, correlationId);
      throw new ServiceUnavailableError('Unable to process payment at this time. Please retry later.');
    }
  }

  private validateInput(input: ChargePaymentInput) {
    if (!input.tripId) {
      throw new ValidationError('tripId is required');
    }
    if (!input.riderId) {
      throw new ValidationError('riderId is required');
    }
    if (!input.currency) {
      throw new ValidationError('currency is required');
    }
    if (typeof input.amount !== 'number' || Number.isNaN(input.amount)) {
      throw new ValidationError('amount must be a number');
    }
    if (input.amount <= 0) {
      throw new ValidationError('amount must be greater than zero');
    }
    if (input.idempotencyKey && input.idempotencyKey.length < 10) {
      throw new ConflictError('idempotencyKey must be at least 10 characters');
    }
  }

  private publishEvents(payment: Payment, correlationId?: string) {
    if (!this.eventPublisher) {
      return;
    }
    const eventsTopic = TOPIC_CONFIGS[KafkaTopics.PAYMENT_EVENTS];
    const notificationsTopic = TOPIC_CONFIGS[KafkaTopics.PAYMENT_NOTIFICATIONS];
    const partition = getPartitionForPayment(payment.id, eventsTopic.partitions || 3);
    const event = PaymentEventFactory.createPaymentSucceededEvent(payment);

    Promise.all([
      this.eventPublisher.publish(eventsTopic.topic, event, partition).catch(error =>
        Logger.error('Failed to publish payment event', correlationId, {
          topic: eventsTopic.topic,
          error: String(error),
        })
      ),
      this.eventPublisher.publish(notificationsTopic.topic, event, partition).catch(error =>
        Logger.error('Failed to publish payment notification event', correlationId, {
          topic: notificationsTopic.topic,
          error: String(error),
        })
      ),
    ]).catch(() => {
      // errors already logged
    });
  }

  private publishFailure(payment: Payment, correlationId?: string) {
    if (!this.eventPublisher) {
      return;
    }
    const eventsTopic = TOPIC_CONFIGS[KafkaTopics.PAYMENT_EVENTS];
    const notificationsTopic = TOPIC_CONFIGS[KafkaTopics.PAYMENT_NOTIFICATIONS];
    const partition = getPartitionForPayment(payment.id, eventsTopic.partitions || 3);
    const event = PaymentEventFactory.createPaymentFailedEvent(payment);

    Promise.all([
      this.eventPublisher.publish(eventsTopic.topic, event, partition).catch(error =>
        Logger.error('Failed to publish payment failure event', correlationId, {
          topic: eventsTopic.topic,
          error: String(error),
        })
      ),
      this.eventPublisher.publish(notificationsTopic.topic, event, partition).catch(error =>
        Logger.error('Failed to publish payment failure notification event', correlationId, {
          topic: notificationsTopic.topic,
          error: String(error),
        })
      ),
    ]).catch(() => undefined);
  }
}

