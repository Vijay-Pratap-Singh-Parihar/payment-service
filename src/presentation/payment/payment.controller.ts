import { Request, Response, NextFunction } from 'express';
import { ChargePaymentUseCase } from '../../application/payment/usecases/charge-payment.usecase';
import { RefundPaymentUseCase } from '../../application/payment/usecases/refund-payment.usecase';
import { GetPaymentUseCase } from '../../application/payment/usecases/get-payment.usecase';
import { ListPaymentsUseCase } from '../../application/payment/usecases/list-payments.usecase';
import { Payment } from '../../domain/payment/payment.entity';

export class PaymentController {
  constructor(
    private readonly chargePayment: ChargePaymentUseCase,
    private readonly refundPayment: RefundPaymentUseCase,
    private readonly getPayment: GetPaymentUseCase,
    private readonly listPayments: ListPaymentsUseCase
  ) {}

  charge = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const correlationId = (res.locals as { correlationId?: string }).correlationId;
      const payment = await this.chargePayment.execute(req.body, correlationId);
      res.status(201).json(this.toResponse(payment));
    } catch (error) {
      next(error);
    }
  };

  refund = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const correlationId = (res.locals as { correlationId?: string }).correlationId;
      const payment = await this.refundPayment.execute(
        { paymentId: req.params.id, amount: req.body?.amount, reason: req.body?.reason },
        correlationId
      );
      res.status(200).json(this.toResponse(payment));
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payment = await this.getPayment.execute(req.params.id);
      res.status(200).json(this.toResponse(payment));
    } catch (error) {
      next(error);
    }
  };

  list = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const limit = req.query.limit ? Number(req.query.limit) : 100;
      const payments = await this.listPayments.execute(Number.isNaN(limit) ? 100 : limit);
      res.status(200).json(payments.map(payment => this.toResponse(payment)));
    } catch (error) {
      next(error);
    }
  };

  private toResponse(payment: Payment) {
    const data = payment.toJSON();
    return {
      id: data.id,
      tripId: data.tripId,
      riderId: data.riderId,
      driverId: data.driverId,
      amount: data.amount,
      currency: data.currency,
      status: data.status,
      paymentMethodId: data.paymentMethodId,
      idempotencyKey: data.idempotencyKey,
      provider: data.provider,
      transactionId: data.transactionId,
      failureReason: data.failureReason,
      metadata: data.metadata,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  }
}

