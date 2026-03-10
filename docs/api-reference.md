# API Reference

## Base URL

- Development: `http://localhost:3001`
- Production: TBD

## Authentication

All protected endpoints require a JWT token in the `Authorization` header:
```
Authorization: Bearer <token>
```

Obtain a token via the OTP authentication flow (see Auth endpoints).

## Endpoints

### Health Check
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/health` | No | Server health check |

### Webhooks (Public)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/webhooks/whatsapp` | Signature | Meta webhook verification |
| POST | `/webhooks/whatsapp` | Signature | Receive WhatsApp messages |
| GET | `/webhooks/instagram` | Signature | Meta webhook verification |
| POST | `/webhooks/instagram` | Signature | Receive Instagram DMs |
| POST | `/webhooks/email` | Signature | Receive inbound emails |

### Auth
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/request-otp` | No | Send OTP to phone via WhatsApp |
| POST | `/auth/verify-otp` | No | Verify OTP, return JWT |
| POST | `/auth/refresh` | JWT | Refresh JWT token |

### Conversations
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/conversations` | JWT | List with filters |
| GET | `/conversations/:id` | JWT | Detail with messages |
| POST | `/conversations/:id/messages` | JWT | Send agent reply |
| PATCH | `/conversations/:id/mode` | JWT | Change mode |
| PATCH | `/conversations/:id/resolve` | JWT | Mark resolved |
| PATCH | `/conversations/:id/assign` | JWT | Assign to agent |

### Inventory
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/inventory` | JWT | List products with stock |
| GET | `/inventory/low-stock` | JWT | Low stock alerts |
| GET | `/inventory/:productId` | JWT | Product detail |
| POST | `/inventory/:productId/update` | JWT | Update stock |
| POST | `/inventory/bulk-update` | JWT | CSV bulk update |

### Analytics
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/analytics/overview` | JWT | Summary stats |
| GET | `/analytics/intents` | JWT | Intent distribution |
| GET | `/analytics/products` | JWT | Top queried products |
| GET | `/analytics/peak-hours` | JWT | Volume by hour |

### Tenants (Super Admin)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/tenants` | Admin | Create tenant |
| GET | `/tenants/:id/config` | Admin | Get config |
| PUT | `/tenants/:id/config` | Admin | Update config |
