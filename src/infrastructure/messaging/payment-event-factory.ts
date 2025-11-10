import { Payment } from '../../domain/payment/payment.entity';
import { PaymentEvent } from '../../domain/messaging/event-publisher.port';

export class PaymentEventFactory {
  static createPaymentSucceededEvent(payment: Payment): PaymentEvent {
    return {
      eventType: 'payment.success',
      occurredAt: new Date().toISOString(),
      data: {
        paymentId: payment.id,
        tripId: payment.tripId,
        riderId: payment.riderId,
        driverId: payment.driverId,
        amount: payment.amount,
        currency: payment.currency,
        transactionId: payment.transactionId,
        provider: payment.provider,
        status: payment.status,
        idempotencyKey: payment.idempotencyKey,
      },
    };
  }

  static createPaymentFailedEvent(payment: Payment): PaymentEvent {
    return {
      eventType: 'payment.failed',
      occurredAt: new Date().toISOString(),
      data: {
        paymentId: payment.id,
        tripId: payment.tripId,
        riderId: payment.riderId,
        driverId: payment.driverId,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        failureReason: payment.failureReason,
        idempotencyKey: payment.idempotencyKey,
      },
    };
  }

  static createPaymentRefundedEvent(payment: Payment): PaymentEvent {
    return {
      eventType: 'payment.refunded',
      occurredAt: new Date().toISOString(),
      data: {
        paymentId: payment.id,
        tripId: payment.tripId,
        riderId: payment.riderId,
        amount: payment.amount,
        currency: payment.currency,
        transactionId: payment.transactionId,
        status: payment.status,
        idempotencyKey: payment.idempotencyKey,
      },
    };
  }
}

