import { PaymentRepositoryPort } from '../../domain/payment/payment.repository.port';
import { Payment } from '../../domain/payment/payment.entity';
import { PaymentModel, PaymentDocument } from '../database/payment.schema';

function mapDocumentToEntity(doc: PaymentDocument): Payment {
  return Payment.restore({
    id: doc.paymentId,
    tripId: doc.tripId,
    riderId: doc.riderId,
    driverId: doc.driverId,
    amount: doc.amount,
    currency: doc.currency,
    status: doc.status,
    paymentMethodId: doc.paymentMethodId,
    idempotencyKey: doc.idempotencyKey,
    provider: doc.provider,
    transactionId: doc.transactionId,
    failureReason: doc.failureReason,
    metadata: (doc.metadata || undefined) as Record<string, unknown> | undefined,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  });
}

export class PaymentRepositoryMongoDB implements PaymentRepositoryPort {
  async save(payment: Payment): Promise<Payment> {
    const props = payment.toJSON();
    await PaymentModel.create({
      paymentId: props.id,
      tripId: props.tripId,
      riderId: props.riderId,
      driverId: props.driverId,
      amount: props.amount,
      currency: props.currency,
      status: props.status,
      paymentMethodId: props.paymentMethodId,
      idempotencyKey: props.idempotencyKey,
      provider: props.provider,
      transactionId: props.transactionId,
      failureReason: props.failureReason,
      metadata: props.metadata,
      createdAt: props.createdAt,
      updatedAt: props.updatedAt,
    });
    return payment;
  }

  async update(payment: Payment): Promise<Payment> {
    const props = payment.toJSON();
    await PaymentModel.updateOne(
      { paymentId: props.id },
      {
        $set: {
          tripId: props.tripId,
          riderId: props.riderId,
          driverId: props.driverId,
          amount: props.amount,
          currency: props.currency,
          status: props.status,
          paymentMethodId: props.paymentMethodId,
          idempotencyKey: props.idempotencyKey,
          provider: props.provider,
          transactionId: props.transactionId,
          failureReason: props.failureReason,
          metadata: props.metadata,
          updatedAt: props.updatedAt,
        },
      },
      { upsert: false }
    );
    return payment;
  }

  async findById(id: string): Promise<Payment | null> {
    const doc = await PaymentModel.findOne({ paymentId: id }).exec();
    return doc ? mapDocumentToEntity(doc) : null;
  }

  async findByTripId(tripId: string): Promise<Payment | null> {
    const doc = await PaymentModel.findOne({ tripId }).sort({ createdAt: -1 }).exec();
    return doc ? mapDocumentToEntity(doc) : null;
  }

  async findByIdempotencyKey(idempotencyKey: string): Promise<Payment | null> {
    const doc = await PaymentModel.findOne({ idempotencyKey }).exec();
    return doc ? mapDocumentToEntity(doc) : null;
  }

  async list(limit = 100): Promise<Payment[]> {
    const docs = await PaymentModel.find().sort({ createdAt: -1 }).limit(limit).exec();
    return docs.map(mapDocumentToEntity);
  }
}

