import { PaymentRepositoryPort } from '../../../domain/payment/payment.repository.port';

export class ListPaymentsUseCase {
  constructor(private readonly repository: PaymentRepositoryPort) {}

  execute(limit = 100) {
    return this.repository.list(limit);
  }
}

