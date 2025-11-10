import { Router } from 'express';
import { PaymentController } from './payment.controller';

export function createPaymentRoutes(controller: PaymentController): Router {
  const router = Router();

  router.get('/', controller.list);
  router.get('/:id', controller.getById);
  router.post('/charge', controller.charge);
  router.post('/:id/refund', controller.refund);

  return router;
}

