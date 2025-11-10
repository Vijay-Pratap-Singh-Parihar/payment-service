import { EventPublisherPort, PaymentEvent } from '../../domain/messaging/event-publisher.port';
import { KafkaConfigManager } from './kafka.config';
import { Logger } from '../../shared/logging/logger';

export class KafkaEventPublisher implements EventPublisherPort {
  private producer = KafkaConfigManager.getInstance().getProducer();

  async publish(topic: string, event: PaymentEvent, partition?: number): Promise<void> {
    try {
      await this.producer.send({
        topic,
        messages: [
          {
            key: (event.data?.paymentId as string) || (event.data?.tripId as string) || undefined,
            value: JSON.stringify(event),
            partition,
          },
        ],
      });
      Logger.info('Published event to Kafka', undefined, {
        topic,
        eventType: event.eventType,
        partition,
      });
    } catch (error) {
      Logger.error('Failed to publish Kafka event', undefined, {
        topic,
        eventType: event.eventType,
        error: String(error),
      });
      throw error;
    }
  }
}

