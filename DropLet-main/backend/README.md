# Goal Setting Backend

Simple Node.js + Express API for managing water conservation goals.

## Quick start

```bash
npm install
npm run dev
```

Create a `.env` file (or update the provided one) with:

```
PORT=4000
MONGODB_URI=your-mongodb-connection-string
OPENAI_API_KEY=your-openai-api-key
# Optional: override the default model (defaults to gpt-4o-mini)
OPENAI_MODEL=gpt-4o-mini
```

## API endpoints

All routes are prefixed with `/api`.

- `GET /api/health` – service status
- `GET /api/goals` – list all goals
- `POST /api/goals` – create a goal
- `GET /api/goals/:id` – get a single goal
- `PUT /api/goals/:id` – replace a goal document
- `PATCH /api/goals/:id` – partially update selected fields
- `DELETE /api/goals/:id` – delete a goal
- `GET /api/quotes/daily` – generate a daily motivational tip about water usage (uses OpenAI when `OPENAI_API_KEY` is configured, otherwise falls back to rule-based tips)

### Example create request

```http
POST /api/goals HTTP/1.1
Content-Type: application/json

{
  "description": "Reduce water usage to 100L/day",
  "targetLiters": 100,
  "deadline": "2025-12-31",
  "progressPercentage": 0
}
```

### Example partial update (progress)

```http
PATCH /api/goals/64f1c123abc456def7890123 HTTP/1.1
Content-Type: application/json

{
  "progressPercentage": 42,
  "status": "active"
}
```

## Testing

```bash
npm test               # existing health-check smoke test
node tests/quoteSmoke.js  # quick check for the AI quote endpoint
```

Both smoke tests spin up the Express app in-memory using an ephemeral port, so they finish quickly.
