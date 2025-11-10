import { Schema, model, Document } from 'mongoose';
import { PaymentStatus } from '../../domain/payment/payment-status';

export interface PaymentDocument extends Document {
  paymentId: string;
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

const PaymentSchema = new Schema<PaymentDocument>(
  {
    paymentId: { type: String, required: true, unique: true, index: true },
    tripId: { type: String, required: true, index: true },
    riderId: { type: String, required: true, index: true },
    driverId: { type: String },
    amount: { type: Number, required: true },
    currency: { type: String, required: true },
    status: { type: String, required: true, index: true },
    paymentMethodId: { type: String },
    idempotencyKey: { type: String, index: true, unique: true, sparse: true },
    provider: { type: String },
    transactionId: { type: String, index: true },
    failureReason: { type: String },
    metadata: { type: Schema.Types.Mixed },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const PaymentModel = model<PaymentDocument>('Payment', PaymentSchema);

