export interface PaymentEvent {
  eventType: string;
  occurredAt: string;
  data: Record<string, unknown>;
}

export interface EventPublisherPort {
  publish(topic: string, event: PaymentEvent, partition?: number): Promise<void>;
}

