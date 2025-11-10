import { PaymentStatus } from './payment-status';
import { ValidationError } from '../../shared/errors/app-error';

export interface PaymentProps {
  id: string;
  tripId: string;
  riderId: string;
  driverId?: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethodId?: string;
  idempotencyKey?: string;
  provider?: string;
  transactionId?: string;
  failureReason?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePaymentProps {
  id: string;
  tripId: string;
  riderId: string;
  amount: number;
  currency: string;
  paymentMethodId?: string;
  idempotencyKey?: string;
  driverId?: string;
  metadata?: Record<string, unknown>;
  provider?: string;
}

export class Payment {
  private props: PaymentProps;

  private constructor(props: PaymentProps) {
    this.props = props;
  }

  static create(props: CreatePaymentProps): Payment {
    if (!props.id) {
      throw new ValidationError('Payment id is required');
    }
    if (!props.tripId) {
      throw new ValidationError('tripId is required');
    }
    if (!props.riderId) {
      throw new ValidationError('riderId is required');
    }
    if (!props.currency) {
      throw new ValidationError('currency is required');
    }
    if (props.amount <= 0) {
      throw new ValidationError('amount must be greater than zero');
    }

    const now = new Date();
    return new Payment({
      id: props.id,
      tripId: props.tripId,
      riderId: props.riderId,
      driverId: props.driverId,
      amount: Math.round(props.amount * 100) / 100,
      currency: props.currency.toUpperCase(),
      status: 'pending',
      paymentMethodId: props.paymentMethodId,
      idempotencyKey: props.idempotencyKey,
      provider: props.provider,
      metadata: props.metadata,
      createdAt: now,
      updatedAt: now,
    });
  }

  static restore(props: PaymentProps): Payment {
    return new Payment(props);
  }

  markProcessing() {
    this.props.status = 'processing';
    this.touch();
  }

  markSucceeded(transactionId?: string) {
    this.props.status = 'succeeded';
    this.props.transactionId = transactionId;
    this.props.failureReason = undefined;
    this.touch();
  }

  markFailed(reason: string) {
    this.props.status = 'failed';
    this.props.failureReason = reason;
    this.touch();
  }

  markRefunded(transactionId?: string) {
    this.props.status = 'refunded';
    if (transactionId) {
      this.props.transactionId = transactionId;
    }
    this.touch();
  }

  updateProvider(provider: string) {
    this.props.provider = provider;
    this.touch();
  }

  private touch() {
    this.props.updatedAt = new Date();
  }

  toJSON(): PaymentProps {
    return { ...this.props };
  }

  get id() {
    return this.props.id;
  }

  get tripId() {
    return this.props.tripId;
  }

  get riderId() {
    return this.props.riderId;
  }

  get driverId() {
    return this.props.driverId;
  }

  get amount() {
    return this.props.amount;
  }

  get currency() {
    return this.props.currency;
  }

  get status() {
    return this.props.status;
  }

  get paymentMethodId() {
    return this.props.paymentMethodId;
  }

  get idempotencyKey() {
    return this.props.idempotencyKey;
  }

  get provider() {
    return this.props.provider;
  }

  get transactionId() {
    return this.props.transactionId;
  }

  get failureReason() {
    return this.props.failureReason;
  }

  get metadata() {
    return this.props.metadata;
  }

  get createdAt() {
    return this.props.createdAt;
  }

  get updatedAt() {
    return this.props.updatedAt;
  }
}

