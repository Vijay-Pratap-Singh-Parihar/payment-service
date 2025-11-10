import express from 'express';
import 'dotenv/config';

import { MongoDBConfig } from './infrastructure/database/mongodb.config';
import { KafkaConfigManager } from './infrastructure/messaging/kafka.config';
import { PaymentRepositoryMongoDB } from './infrastructure/repositories/payment.repository.mongodb';
import { MockPaymentGateway } from './infrastructure/providers/mock-payment-gateway';
import { KafkaEventPublisher } from './infrastructure/messaging/kafka-event-publisher';
import { ChargePaymentUseCase } from './application/payment/usecases/charge-payment.usecase';
import { RefundPaymentUseCase } from './application/payment/usecases/refund-payment.usecase';
import { GetPaymentUseCase } from './application/payment/usecases/get-payment.usecase';
import { ListPaymentsUseCase } from './application/payment/usecases/list-payments.usecase';
import { PaymentController } from './presentation/payment/payment.controller';
import { createPaymentRoutes } from './presentation/payment/payment.routes';
import { correlationIdMiddleware } from './presentation/middleware/correlation-id';
import { errorHandler } from './presentation/middleware/error-handler';
import { createMetricsHandler } from './infrastructure/metrics/metrics';
import { Logger } from './shared/logging/logger';

const app = express();
app.use(express.json());
app.use(correlationIdMiddleware);

app.get('/health', (_req, res) => res.status(200).json({ status: 'OK', service: 'payment-service' }));

const mongo = MongoDBConfig.getInstance();
const kafka = KafkaConfigManager.getInstance();

const paymentRepository = new PaymentRepositoryMongoDB();
const paymentGateway = new MockPaymentGateway();
const eventPublisher = new KafkaEventPublisher();

const chargePaymentUseCase = new ChargePaymentUseCase(paymentRepository, paymentGateway, eventPublisher);
const refundPaymentUseCase = new RefundPaymentUseCase(paymentRepository, paymentGateway, eventPublisher);
const getPaymentUseCase = new GetPaymentUseCase(paymentRepository);
const listPaymentsUseCase = new ListPaymentsUseCase(paymentRepository);

const paymentController = new PaymentController(
  chargePaymentUseCase,
  refundPaymentUseCase,
  getPaymentUseCase,
  listPaymentsUseCase
);

app.use('/v1/payments', createPaymentRoutes(paymentController));
app.get('/metrics', createMetricsHandler(paymentRepository));

app.use(errorHandler);

const PORT = Number(process.env.PORT || 3003);

async function start() {
  try {
    await mongo.connect();
    await kafka.connect();
    app.listen(PORT, () => {
      Logger.info(`💳 Payment Service running on port ${PORT}`);
    });
  } catch (error) {
    Logger.error('Failed to start payment service', undefined, { error: String(error) });
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  Logger.info('SIGTERM received, shutting down gracefully');
  await kafka.disconnect();
  await mongo.disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  Logger.info('SIGINT received, shutting down gracefully');
  await kafka.disconnect();
  await mongo.disconnect();
  process.exit(0);
});

start();
