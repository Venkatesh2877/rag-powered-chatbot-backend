const express = require("express");
const router = express.Router();
const { v4: uuidv4 } = require("uuid");
const { redisUtils } = require("../config/redis");

router.get("/", (req, res) => {
  res.json({
    message: "RAG-Powered Chatbot API",
    version: "1.0.0",
    endpoints: {
      chat: "/api/chat",
      cache: "/api/cache",
      health: "/health",
    },
    documentation: "https://github.com/your-repo/rag-chatbot",
  });
});

// Helper to get Redis key for a session
function getSessionKey(sessionId) {
  return `chat:session:${sessionId}`;
}

// POST /chat - send a message, get response, store in Redis
router.post("/chat", async (req, res, next) => {
  try {
    let { sessionId, message } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }
    if (!sessionId) {
      sessionId = uuidv4();
    }

    const sessionKey = getSessionKey(sessionId);
    let history = (await redisUtils.get(sessionKey)) || [];
    console.log(history);
    // Add user message to history
    history.push({
      role: "user",
      content: message,
      timestamp: new Date().toISOString(),
    });

    // Simulate chatbot response (replace with real model call)
    const botResponse = {
      role: "bot",
      content: `Echo: ${message}`,
      timestamp: new Date().toISOString(),
    };
    history.push(botResponse);

    await redisUtils.setex(sessionKey, 60 * 60 * 24, history);

    res.json({
      sessionId,
      response: botResponse.content,
      history,
    });
  } catch (err) {
    next(err);
  }
});

// GET /cache/:sessionId - fetch session's chat history
router.get("/cache/:sessionId", async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    console.log(sessionId);
    if (!sessionId) {
      return res.status(400).json({ error: "Session ID is required" });
    }
    const sessionKey = getSessionKey(sessionId);
    const existsInRedis = await redisUtils.exists(sessionKey);
    if (!existsInRedis) {
      return res.status(404).json({ error: "Session not found" });
    }
    const history = await redisUtils.get(sessionKey);
    res.json({ sessionId, history });
  } catch (err) {
    next(err);
  }
});

// DELETE /cache/:sessionId - clear session's chat history
router.delete("/history/:sessionId", async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    if (!sessionId) {
      return res.status(400).json({ error: "Session ID is required" });
    }
    const sessionKey = getSessionKey(sessionId);
    const existsInRedis = await redisUtils.exists(sessionKey);
    if (!existsInRedis) {
      return res.status(404).json({ error: "Session not found" });
    }
    await redisUtils.del(sessionKey);
    res.json({ sessionId, cleared: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
