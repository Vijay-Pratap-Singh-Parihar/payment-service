export type PaymentStatus = 'pending' | 'processing' | 'succeeded' | 'failed' | 'refunded';

export function isTerminalStatus(status: PaymentStatus): boolean {
  return status === 'succeeded' || status === 'failed' || status === 'refunded';
}

