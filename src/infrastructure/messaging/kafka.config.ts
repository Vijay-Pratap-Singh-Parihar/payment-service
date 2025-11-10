import { Kafka, KafkaConfig, Producer, ProducerConfig } from 'kafkajs';
import { Logger } from '../../shared/logging/logger';

export class KafkaConfigManager {
  private static instance: KafkaConfigManager;
  private kafka: Kafka;
  private producer: Producer;

  private constructor() {
    const kafkaConfig: KafkaConfig = {
      clientId: process.env.KAFKA_CLIENT_ID || 'payment-service',
      brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
      retry: {
        retries: 8,
        initialRetryTime: 100,
        multiplier: 2,
        maxRetryTime: 30000,
      },
    };

    const producerConfig: ProducerConfig = {
      allowAutoTopicCreation: true,
      maxInFlightRequests: 1,
      idempotent: true,
      transactionTimeout: 30000,
    };

    this.kafka = new Kafka(kafkaConfig);
    this.producer = this.kafka.producer(producerConfig);
  }

  static getInstance(): KafkaConfigManager {
    if (!KafkaConfigManager.instance) {
      KafkaConfigManager.instance = new KafkaConfigManager();
    }
    return KafkaConfigManager.instance;
  }

  getProducer(): Producer {
    return this.producer;
  }

  async connect(): Promise<void> {
    try {
      await this.producer.connect();
      Logger.info('Kafka producer connected');
    } catch (error) {
      Logger.error('Kafka producer connection failed', undefined, { error: String(error) });
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    try {
      await this.producer.disconnect();
      Logger.info('Kafka producer disconnected');
    } catch (error) {
      Logger.error('Kafka producer disconnection failed', undefined, { error: String(error) });
    }
  }
}

