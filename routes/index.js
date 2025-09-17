const express = require("express");
const router = express.Router();
const { v4: uuidv4 } = require("uuid");
const { redisUtils } = require("../config/redis");
const multer = require("multer");
const { ingestPDF } = require("../services/pdfIngest");
const upload = multer({ dest: "uploads/" });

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

function getSessionKey(sessionId) {
  return `chat:session:${sessionId}`;
}

router.post("/ingest-pdf", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }
  const filePath = req.file.path;
  console.log(filePath);
  const result = await ingestPDF(filePath);
  res.json(result);
});

// router.post("/query", async (req, res) => {
//   const { message } = req.body;
//   const answer = await queryRAG(message);
//   res.json({ answer });
// });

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
    history.push({
      role: "user",
      content: message,
      timestamp: new Date().toISOString(),
    });
    const answer = await queryRAG(message);
    console.log("answer", answer);
    const botResponse = {
      role: "bot",
      content: `Echo: ${answer}`,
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
