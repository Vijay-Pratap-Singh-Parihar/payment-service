# Payment Service cURL Guide

Quick reference for exercising the payment-service endpoints once the stack is running (via docker-compose or locally). Replace sample IDs, amounts, and tokens with real values as needed.

> All commands assume the service is reachable at `http://localhost:3003`.  
> Include a unique `Idempotency-Key` header (min 10 characters) on charge requests to avoid duplicates.

---

## Health & Metrics

### Health Check
```bash
curl -X GET http://localhost:3003/health
```

### Prometheus Metrics
```bash
curl -X GET http://localhost:3003/metrics
```

---

## Charge a Trip

### Basic Charge (JSON body)
```bash
curl -X POST http://localhost:3003/v1/payments/charge \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: trip-123-charge-001" \
  -d '{
    "tripId": "trip-123",
    "riderId": "rider-456",
    "driverId": "driver-789",
    "amount": 18.75,
    "currency": "USD",
    "paymentMethodId": "pm-card-visa",
    "metadata": {
      "surgeMultiplier": 1.2,
      "distanceKm": 8.5
    }
  }'
```

### Simulate Payment Failure
```bash
curl -X POST http://localhost:3003/v1/payments/charge \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: trip-124-charge-001" \
  -H "PAYMENT_FORCE_FAILURE: true" \
  -d '{
    "tripId": "trip-124",
    "riderId": "rider-002",
    "amount": 25.00,
    "currency": "USD"
  }'
```

---

## Retrieve Payments

### Get by ID
```bash
curl -X GET http://localhost:3003/v1/payments/<paymentId>
```

### List Recent Payments (optional limit)
```bash
curl -G http://localhost:3003/v1/payments \
  --data-urlencode "limit=50"
```

---

## Refund a Payment

### Full Refund
```bash
curl -X POST http://localhost:3003/v1/payments/<paymentId>/refund \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Rider reported overcharge"
  }'
```

### Partial Refund
```bash
curl -X POST http://localhost:3003/v1/payments/<paymentId>/refund \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 5.00,
    "reason": "Courtesy credit"
  }'
```

---

## Observability & Debugging Tips

- Add `-H "x-correlation-id: <id>"` to any call to trace logs end-to-end.
- Inspect notification-service logs/DB after a `payment.success` or `payment.failed` event to confirm downstream processing.
- Use `PAYMENT_GATEWAY_FAILURE_RATE` env var (0-1) in docker-compose to simulate random gateway failures during testing.

