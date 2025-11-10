import {
  ChargePaymentRequest,
  ChargePaymentResponse,
  PaymentGatewayPort,
  RefundPaymentRequest,
  RefundPaymentResponse,
} from '../../domain/payment/payment-gateway.port';
import { randomUUID } from 'crypto';

export class MockPaymentGateway implements PaymentGatewayPort {
  private readonly failureRate: number;
  private readonly providerName: string;

  constructor() {
    this.failureRate = Number(process.env.PAYMENT_GATEWAY_FAILURE_RATE || '0');
    this.providerName = process.env.PAYMENT_GATEWAY_NAME || 'mock-stripe';
  }

  name(): string {
    return this.providerName;
  }

  async charge(request: ChargePaymentRequest): Promise<ChargePaymentResponse> {
    const shouldFail = Math.random() < this.failureRate || process.env.PAYMENT_FORCE_FAILURE === 'true';

    if (shouldFail) {
      return {
        success: false,
        failureReason: 'payment_declined',
        rawResponse: {
          errorCode: 'card_declined',
          message: 'Your card was declined.',
        },
      };
    }

    return {
      success: true,
      transactionId: randomUUID(),
      provider: this.providerName,
      rawResponse: {
        amount: request.amount,
        currency: request.currency,
        riderId: request.riderId,
        tripId: request.tripId,
      },
    };
  }

  async refund(_request: RefundPaymentRequest): Promise<RefundPaymentResponse> {
    const shouldFail = Math.random() < this.failureRate / 2;

    if (shouldFail) {
      return {
        success: false,
        failureReason: 'refund_failed',
        rawResponse: {
          errorCode: 'refund_error',
          message: 'Unable to process refund at this time.',
        },
      };
    }

    return {
      success: true,
      transactionId: randomUUID(),
    };
  }
}

