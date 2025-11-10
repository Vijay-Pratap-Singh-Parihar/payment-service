import { PaymentRepositoryPort } from '../../../domain/payment/payment.repository.port';
import { NotFoundError } from '../../../shared/errors/app-error';

export class GetPaymentUseCase {
  constructor(private readonly repository: PaymentRepositoryPort) {}

  async execute(paymentId: string) {
    const payment = await this.repository.findById(paymentId);
    if (!payment) {
      throw new NotFoundError('Payment');
    }
    return payment;
  }
}

