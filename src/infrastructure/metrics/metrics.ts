import { Request, Response } from 'express';
import { PaymentRepositoryPort } from '../../domain/payment/payment.repository.port';

const counters: Record<string, number> = Object.create(null);

export const METRIC_PAYMENTS_PROCESSED_TOTAL = 'payments_processed_total';
export const METRIC_PAYMENTS_SUCCEEDED_TOTAL = 'payments_succeeded_total';
export const METRIC_PAYMENTS_FAILED_TOTAL = 'payments_failed_total';
export const METRIC_PAYMENTS_REFUNDED_TOTAL = 'payments_refunded_total';
export const METRIC_PAYMENTS_TOTAL = 'payments_total';

export function inc(metric: string, by = 1) {
  counters[metric] = (counters[metric] || 0) + by;
}

export function set(metric: string, value: number) {
  counters[metric] = value;
}

export function createMetricsHandler(repo: PaymentRepositoryPort) {
  return async (_req: Request, res: Response) => {
    const payments = await repo.list(1000);
    set(METRIC_PAYMENTS_TOTAL, payments.length);

    res.setHeader('Content-Type', 'text/plain; version=0.0.4');
    let body = '';

    body += `# HELP ${METRIC_PAYMENTS_PROCESSED_TOTAL} Total number of payment charges processed\n`;
    body += `# TYPE ${METRIC_PAYMENTS_PROCESSED_TOTAL} counter\n`;
    body += `${METRIC_PAYMENTS_PROCESSED_TOTAL} ${counters[METRIC_PAYMENTS_PROCESSED_TOTAL] || 0}\n`;

    body += `# HELP ${METRIC_PAYMENTS_SUCCEEDED_TOTAL} Total number of payment charges succeeded\n`;
    body += `# TYPE ${METRIC_PAYMENTS_SUCCEEDED_TOTAL} counter\n`;
    body += `${METRIC_PAYMENTS_SUCCEEDED_TOTAL} ${counters[METRIC_PAYMENTS_SUCCEEDED_TOTAL] || 0}\n`;

    body += `# HELP ${METRIC_PAYMENTS_FAILED_TOTAL} Total number of payment charges failed\n`;
    body += `# TYPE ${METRIC_PAYMENTS_FAILED_TOTAL} counter\n`;
    body += `${METRIC_PAYMENTS_FAILED_TOTAL} ${counters[METRIC_PAYMENTS_FAILED_TOTAL] || 0}\n`;

    body += `# HELP ${METRIC_PAYMENTS_REFUNDED_TOTAL} Total number of payments refunded\n`;
    body += `# TYPE ${METRIC_PAYMENTS_REFUNDED_TOTAL} counter\n`;
    body += `${METRIC_PAYMENTS_REFUNDED_TOTAL} ${counters[METRIC_PAYMENTS_REFUNDED_TOTAL] || 0}\n`;

    body += `# HELP ${METRIC_PAYMENTS_TOTAL} Current total payments recorded\n`;
    body += `# TYPE ${METRIC_PAYMENTS_TOTAL} gauge\n`;
    body += `${METRIC_PAYMENTS_TOTAL} ${counters[METRIC_PAYMENTS_TOTAL] || 0}\n`;

    res.status(200).send(body);
  };
}

