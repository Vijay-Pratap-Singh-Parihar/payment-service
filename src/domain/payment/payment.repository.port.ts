import { Payment } from './payment.entity';

export interface PaymentRepositoryPort {
  save(payment: Payment): Promise<Payment>;
  update(payment: Payment): Promise<Payment>;
  findById(id: string): Promise<Payment | null>;
  findByTripId(tripId: string): Promise<Payment | null>;
  findByIdempotencyKey(idempotencyKey: string): Promise<Payment | null>;
  list(limit?: number): Promise<Payment[]>;
}

