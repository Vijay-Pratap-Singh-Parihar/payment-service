export interface ChargePaymentRequest {
  amount: number;
  currency: string;
  paymentMethodId?: string;
  idempotencyKey?: string;
  metadata?: Record<string, unknown>;
  riderId: string;
  tripId: string;
}

export interface ChargePaymentResponse {
  success: boolean;
  transactionId?: string;
  provider?: string;
  failureReason?: string;
  rawResponse?: Record<string, unknown>;
}

export interface RefundPaymentRequest {
  paymentId: string;
  transactionId?: string;
  amount?: number;
  reason?: string;
}

export interface RefundPaymentResponse {
  success: boolean;
  transactionId?: string;
  failureReason?: string;
  rawResponse?: Record<string, unknown>;
}

export interface PaymentGatewayPort {
  charge(request: ChargePaymentRequest): Promise<ChargePaymentResponse>;
  refund(request: RefundPaymentRequest): Promise<RefundPaymentResponse>;
  name(): string;
}

