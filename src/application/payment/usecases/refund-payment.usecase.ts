import { PaymentRepositoryPort } from '../../../domain/payment/payment.repository.port';
import { PaymentGatewayPort } from '../../../domain/payment/payment-gateway.port';
import { EventPublisherPort } from '../../../domain/messaging/event-publisher.port';
import { KafkaTopics, TOPIC_CONFIGS, getPartitionForPayment } from '../../../infrastructure/messaging/kafka-topics.config';
import { PaymentEventFactory } from '../../../infrastructure/messaging/payment-event-factory';
import { METRIC_PAYMENTS_REFUNDED_TOTAL, inc } from '../../../infrastructure/metrics/metrics';
import { NotFoundError, ServiceUnavailableError, ValidationError } from '../../../shared/errors/app-error';
import { Logger } from '../../../shared/logging/logger';
import { Payment } from '../../../domain/payment/payment.entity';

interface RefundPaymentInput {
  paymentId: string;
  amount?: number;
  reason?: string;
}

export class RefundPaymentUseCase {
  constructor(
    private readonly repository: PaymentRepositoryPort,
    private readonly gateway: PaymentGatewayPort,
    private readonly eventPublisher?: EventPublisherPort
  ) {}

  async execute(input: RefundPaymentInput, correlationId?: string) {
    if (!input.paymentId) {
      throw new ValidationError('paymentId is required');
    }

    const payment = await this.repository.findById(input.paymentId);
    if (!payment) {
      throw new NotFoundError('Payment');
    }

    if (payment.status !== 'succeeded') {
      throw new ValidationError('Only succeeded payments can be refunded');
    }

    try {
      const response = await this.gateway.refund({
        paymentId: payment.id,
        transactionId: payment.transactionId,
        amount: input.amount,
        reason: input.reason,
      });

      if (!response.success) {
        Logger.warn('Refund failed from payment gateway', correlationId, {
          paymentId: payment.id,
          reason: response.failureReason,
        });
        throw new ServiceUnavailableError('Unable to complete refund at this time');
      }

      payment.markRefunded(response.transactionId);
      await this.repository.update(payment);
      inc(METRIC_PAYMENTS_REFUNDED_TOTAL, 1);
      this.publishRefund(payment, correlationId);
      Logger.info('Payment refunded', correlationId, {
        paymentId: payment.id,
        tripId: payment.tripId,
      });

      return payment;
    } catch (error) {
      if (error instanceof ServiceUnavailableError || error instanceof ValidationError || error instanceof NotFoundError) {
        throw error;
      }

      Logger.error('Refund threw unexpected error', correlationId, { error: String(error) });
      throw new ServiceUnavailableError('Refund failed due to an unexpected error');
    }
  }

  private publishRefund(payment: Payment, correlationId?: string) {
    if (!this.eventPublisher) {
      return;
    }
    const eventsTopic = TOPIC_CONFIGS[KafkaTopics.PAYMENT_EVENTS];
    const notificationsTopic = TOPIC_CONFIGS[KafkaTopics.PAYMENT_NOTIFICATIONS];
    const partition = getPartitionForPayment(payment.id, eventsTopic.partitions || 3);
    const event = PaymentEventFactory.createPaymentRefundedEvent(payment);

    Promise.all([
      this.eventPublisher.publish(eventsTopic.topic, event, partition).catch(error =>
        Logger.error('Failed to publish refund event', correlationId, {
          topic: eventsTopic.topic,
          error: String(error),
        })
      ),
      this.eventPublisher.publish(notificationsTopic.topic, event, partition).catch(error =>
        Logger.error('Failed to publish refund notification event', correlationId, {
          topic: notificationsTopic.topic,
          error: String(error),
        })
      ),
    ]).catch(() => undefined);
  }
}

