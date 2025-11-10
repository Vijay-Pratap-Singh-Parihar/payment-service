## Payment Service

The Payment Service is responsible for charging and refunding rider trips. It persists payment records in MongoDB and emits domain events to Kafka so other services (like notifications) can react to payment outcomes without tight coupling.

### Key Features

- `POST /v1/payments/charge` &ndash; charges a completed trip with idempotency support via `idempotencyKey`.
- `POST /v1/payments/:id/refund` &ndash; issues a refund for a previously succeeded payment.
- `GET /v1/payments/:id` &ndash; retrieves a single payment.
- `GET /v1/payments` &ndash; lists recent payments (default limit 100).
- `GET /metrics` &ndash; Prometheus-compatible metrics for payments processed, succeeded, failed, and refunded.

On successful or failed charges, the service publishes `payment.success` or `payment.failed` events to the Kafka topics configured via:

- `KAFKA_TOPIC_PAYMENT_EVENTS` (defaults to `payment-events`)
- `KAFKA_TOPIC_PAYMENT_NOTIFICATIONS` (defaults to `payment-notifications`)

The Notification Service consumes `payment-events` and stores outbound notifications in its own database.

### Configuration

| Variable | Description | Default |
| --- | --- | --- |
| `PORT` | HTTP port | `3003` |
| `MONGODB_URI` | MongoDB connection string (without DB name) | `mongodb://localhost:27017` |
| `MONGODB_DB_NAME` | Mongo database name | `payment-service` |
| `KAFKA_BROKERS` | Comma-separated Kafka brokers | `localhost:9092` |
| `KAFKA_CLIENT_ID` | Kafka client id | `payment-service` |
| `PAYMENT_GATEWAY_NAME` | Mock provider label | `mock-stripe` |
| `PAYMENT_GATEWAY_FAILURE_RATE` | 0-1 decimal to simulate failures | `0` |
| `PAYMENT_FORCE_FAILURE` | When `true`, forces gateway failure (useful in tests) | _unset_ |

### Running Locally

```bash
npm install
npm run dev
```

Ensure MongoDB and Kafka are reachable with the configured environment variables before starting. The service will exit if it cannot connect.

### Sequence Overview

1. Rider Service (or Trip Service) calls `POST /v1/payments/charge` with the trip details and idempotency key.
2. Payment Service writes a `processing` record, invokes the payment gateway abstraction, and updates status to `succeeded` or `failed`.
3. On `succeeded` it emits `payment.success`, which Notification Service processes to persist and send receipts. On `failed`, it emits `payment.failed` for failure notifications.
4. Refunds follow a similar process and emit `payment.refunded`.

