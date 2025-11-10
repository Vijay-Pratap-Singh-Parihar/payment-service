export enum KafkaTopics {
  PAYMENT_EVENTS = 'payment-events',
  PAYMENT_NOTIFICATIONS = 'payment-notifications',
}

export interface TopicConfig {
  topic: string;
  partitions?: number;
  replicationFactor?: number;
}

export const TOPIC_CONFIGS: Record<KafkaTopics, TopicConfig> = {
  [KafkaTopics.PAYMENT_EVENTS]: {
    topic: process.env.KAFKA_TOPIC_PAYMENT_EVENTS || 'payment-events',
    partitions: parseInt(process.env.KAFKA_PAYMENT_EVENTS_PARTITIONS || '3', 10),
    replicationFactor: parseInt(process.env.KAFKA_PAYMENT_EVENTS_REPLICATION || '1', 10),
  },
  [KafkaTopics.PAYMENT_NOTIFICATIONS]: {
    topic: process.env.KAFKA_TOPIC_PAYMENT_NOTIFICATIONS || 'payment-notifications',
    partitions: parseInt(process.env.KAFKA_PAYMENT_NOTIFICATIONS_PARTITIONS || '3', 10),
    replicationFactor: parseInt(process.env.KAFKA_PAYMENT_NOTIFICATIONS_REPLICATION || '1', 10),
  },
};

export function getPartitionForPayment(id: string, totalPartitions: number): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = ((hash << 5) - hash + id.charCodeAt(i)) & 0xffffffff;
  }
  return Math.abs(hash) % totalPartitions;
}

