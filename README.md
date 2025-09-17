# RAG-Powered Chatbot Backend

Express.js REST API with Redis integration for a RAG-powered chatbot application. This project is API-only (no WebSocket usage).

## Features

- 🚀 Express.js server with security middleware
- 🔴 Redis integration for caching and session management
- 💬 Chat message storage and retrieval (per-session)
- ⏳ Per-session chat history TTL (defaults to 24 hours)
- 🛡️ Rate limiting and CORS protection
- 📊 Health monitoring and error handling
- 🔧 Environment-based configuration

## Prerequisites

- Node.js (v14 or higher)
- Redis server running locally or accessible

## Installation

1. Navigate to the backend directory:

```bash
cd rag-powered-chatbot-backend
```

2. Install dependencies:

```bash
npm install
```

3. Copy environment file:

```bash
cp .env.example .env
```

4. Update `.env` file with your configuration:

```env
PORT=3001
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
REDIS_URL=redis://127.0.0.1:6379
```

## Running the Server

### Development Mode

```bash
npm run dev
```

### Production Mode

```bash
npm start
```

The server will start on `http://localhost:5000` (or your configured PORT).

## API Endpoints

### Health Check

- `GET /health` - Server and Redis health status

### Chat API

- `POST /api/chat/message` - Store a chat message
- `GET /api/chat/history/:sessionId` - Get chat history for a session
- `DELETE /api/chat/history/:sessionId` - Clear chat history for a session
- `GET /api/chat/sessions` - Get all active chat sessions

All endpoints return JSON responses.

## Redis Configuration

The server connects to Redis via `REDIS_URL` (default: `redis://127.0.0.1:6379`). Make sure Redis is running before starting the server.

Example `.env`:

```env
PORT=5000
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
REDIS_URL=redis://127.0.0.1:6379
```

### TTLs for Chat History

- Chat history for each `sessionId` is stored under the key pattern `chat:<sessionId>`.
- By default, each session's chat history is stored with a TTL of 24 hours (86,400 seconds).
- This TTL is applied when messages are written via `POST /api/chat/message`.

How to change TTLs:

1. Quick change in code (recommended):
   - Open `routes/chat.js` and update the TTL value used in `redisUtils.setex` (defaults to `86400`). You can wire it to an environment variable like `CHAT_TTL_SECONDS`:

```js
// inside routes/chat.js
const CHAT_TTL_SECONDS = parseInt(process.env.CHAT_TTL_SECONDS || "86400", 10);
// ...
await redisUtils.setex(chatKey, CHAT_TTL_SECONDS, existingChat);
```

2. Environment variable (after updating code as above):

```env
CHAT_TTL_SECONDS=604800  # 7 days
```

Notes:

- Fetching history (`GET /api/chat/history/:sessionId`) does not extend the TTL.
- Writing a message resets the TTL for the entire session history to the configured duration.

## Error Handling

The server includes comprehensive error handling:

- Redis connection errors
- Rate limiting (100 requests per 15 minutes per IP)
- Input validation
- Graceful shutdown on SIGTERM/SIGINT

## Security Features

- Helmet.js for security headers
- CORS protection
- Rate limiting
- Input validation
- Error message sanitization in production

## Development

The server uses nodemon for development, which automatically restarts the server when files change.

## License

ISC
