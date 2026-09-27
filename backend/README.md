# WatoFlow Backend API 🚀

WatoFlow is a robust, production-ready backend service for WhatsApp campaign management built with **Node.js**, **TypeScript**, and **Fastify**. It powers CSV recipient imports, phone normalization, dynamic template personalization, campaign scheduling, background queue execution, rate-limited message delivery, and real-time history tracking.

---

## 🌟 Architecture & Directory Structure

Clean modular architecture built with separation of concerns:

```
src/
├── app.ts                  # Fastify application setup (CORS, Helmet, Rate limit, Swagger, Error handler)
├── server.ts               # HTTP server entrypoint and worker scheduler lifecycle
├── config/
│   └── env.ts              # Zod environment variable validation
├── routes/
│   ├── health.routes.ts    # Health & provider readiness checks (/health, /health/provider)
│   ├── recipients.routes.ts# CSV upload, preview confirmation, recipient listing
│   ├── template.routes.ts  # Dynamic variable extraction from message templates
│   ├── campaign.routes.ts  # Campaign creation, preview, start, cancel, retry, history
│   ├── message.routes.ts   # Preview rendering, test message dispatch, message audit logs
│   └── settings.routes.ts # Safe non-sensitive system settings
├── controllers/
│   ├── recipients.controller.ts
│   ├── campaign.controller.ts
│   └── message.controller.ts
├── services/
│   ├── csv.service.ts      # CSV parsing, phone normalization & formula injection protection
│   ├── recipient.service.ts# Recipient data management
│   ├── template.service.ts # Template rendering engine
│   ├── campaign.service.ts # Campaign business logic
│   ├── message.service.ts  # Test message & audit query handler
│   └── watobot/            # Provider abstraction layer
│       ├── provider.interface.ts # WhatsAppProvider interface
│       ├── watobot.client.ts     # Watobot API implementation
│       ├── watobot.types.ts      # API DTOs and configurable specs
│       ├── watobot.errors.ts     # Error classification (401, 429, etc.)
│       ├── mock.provider.ts      # Safe development provider
│       └── index.ts              # Provider factory
├── schemas/
│   ├── recipient.schema.ts
│   ├── campaign.schema.ts
│   └── message.schema.ts
├── types/
│   ├── recipient.ts
│   ├── campaign.ts
│   └── message.ts
├── utils/
│   ├── phone.ts            # E.164 phone validation via libphonenumber-js
│   ├── template.ts         # Template parser & CSV formula sanitizer
│   └── logger.ts           # Redacted Pino logger
├── jobs/
│   └── campaign.worker.ts  # Controlled campaign execution queue with configurable delays
├── repositories/
│   ├── prisma.ts           # Safe Prisma singleton
│   ├── recipient.repository.ts
│   ├── campaign.repository.ts
│   └── message.repository.ts
└── tests/                  # Vitest test suite
```

---

## 📋 Requirements

- **Node.js**: `v18.0.0` or higher (Tested on Node v20/v24)
- **npm**: `v9.0.0` or higher
- **Database**: SQLite (default for development) or PostgreSQL

---

## ⚙️ Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

### `.env` File Example:

```env
PORT=4000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# Watobot API Configuration (used when MOCK_WATOBOT=false)
WATOBOT_API_BASE_URL=https://api.watobot.com
WATOBOT_API_KEY=your_watobot_api_key_here
WATOBOT_TIMEOUT_MS=15000

# Toggle Mock Mode (Set to true during development to prevent real messages)
MOCK_WATOBOT=true

# SQLite / PostgreSQL Connection URL
DATABASE_URL="file:./dev.db"

# Campaign Worker Configuration
MESSAGE_DELAY_MS=5000
MAX_RETRIES=3

# CSV Upload Security Limits
MAX_CSV_SIZE_MB=10
MAX_CSV_ROWS=5000
```

> **Security Note**: Never expose or return `WATOBOT_API_KEY` to the frontend or logs.

---

## 🛠️ Installation & Setup

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Database Setup**:
   Generate Prisma Client and apply migrations:
   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

3. **Development Mode**:
   ```bash
   npm run dev
   ```
   The backend server runs at `http://localhost:4000`.

4. **OpenAPI / Swagger Documentation**:
   Access interactive API documentation at:
   `http://localhost:4000/documentation`

---

## 📡 API Endpoints Summary

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Server status and uptime timestamp |
| `GET` | `/health/provider` | Watobot provider readiness check |
| `POST` | `/api/recipients/import` | Upload CSV and return row validation preview |
| `POST` | `/api/recipients/confirm-import` | Save confirmed recipients into database |
| `GET` | `/api/recipients` | Search & paginate saved recipients |
| `POST` | `/api/template/extract-variables` | Parse variables from template string |
| `POST` | `/api/messages/preview` | Preview personalized rendered messages |
| `POST` | `/api/messages/test` | Dispatch single test message via provider |
| `POST` | `/api/campaigns` | Create new campaign (draft or scheduled) |
| `GET` | `/api/campaigns` | Get campaign history with pagination & search |
| `GET` | `/api/campaigns/:id` | Get campaign details & real-time progress |
| `GET` | `/api/campaigns/:id/preview` | Campaign preview & validation report |
| `POST` | `/api/campaigns/:id/start` | Start campaign dispatch via worker queue |
| `POST` | `/api/campaigns/:id/cancel` | Cancel running campaign execution |
| `POST` | `/api/campaigns/:id/retry-failed` | Retry failed messages (up to MAX_RETRIES) |
| `GET` | `/api/campaigns/:id/messages` | Audit log of sent/failed campaign messages |

---

## 📁 CSV Format & Template Engine

### Expected CSV Headers
CSV files must include a `name` and `phone` column. Additional custom columns (e.g. `course`, `date`, `email`) are dynamically parsed.

```csv
name,phone,email,course,date
Sanjeev,+919876543210,sanjeev@example.com,B.Sc Computer Science,26-09-2026
```

### Template Personalization Syntax
Use double curly braces `{{variable_name}}` matching CSV column names:

```text
Hello {{name}},

Your {{course}} information has been updated.
Date: {{date}}

Thank you.
```

---

## 🤖 Watobot Provider & Mock Mode

The system uses a strict **`WhatsAppProvider`** abstraction (`WatobotProvider implements WhatsAppProvider`).

- **Mock Mode (`MOCK_WATOBOT=true`)**: Simulated dispatch returns immediate success without reaching external networks.
- **Production Mode (`MOCK_WATOBOT=false`)**: Uses `WATOBOT_API_BASE_URL` and `WATOBOT_API_KEY` to connect with Watobot REST endpoints. Handle rate limiting (`429`) with exponential backoff and auth errors (`401`/`403`) by halting invalid campaigns safely.

---

## 🔒 Security Features

- **Formula Injection Protection**: Sanitizes CSV inputs starting with `=`, `+`, `-`, `@`.
- **Credential Protection**: Redacts sensitive headers and API keys from Pino logs.
- **Helmet Headers & Rate Limiting**: Protects endpoints against brute-force attacks.
- **Strict Input Validation**: Zod schemas validate every API payload.

---

## 🧪 Testing

Run unit and integration tests (mock provider active):

```bash
npm test
```

Build production bundle:

```bash
npm run build
```

Start production server:

```bash
npm start
```
