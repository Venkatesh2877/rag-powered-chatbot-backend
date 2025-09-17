const { createClient } = require("redis");

const redisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";
const redisClient = createClient({ url: redisUrl });

redisClient.on("connect", () => {
  console.log("Connecting to Redis...");
});

redisClient.on("ready", () => {
  console.log("Redis client ready");
});

redisClient.on("error", (err) => {
  console.error("Redis client error:", err.message);
});

redisClient.on("end", () => {
  console.log("Redis connection ended");
});

redisClient.on("reconnecting", () => {
  console.log("Reconnecting to Redis...");
});

const redisUtils = {
  async setex(key, seconds, value) {
    try {
      return await redisClient.setEx(key, seconds, JSON.stringify(value));
    } catch (error) {
      console.error("Redis SETEX error:", error);
      throw error;
    }
  },

  async get(key) {
    try {
      const value = await redisClient.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error("Redis GET error:", error);
      throw error;
    }
  },

  async del(key) {
    try {
      return await redisClient.del(key);
    } catch (error) {
      console.error("Redis DEL error:", error);
      throw error;
    }
  },

  async exists(key) {
    try {
      return await redisClient.exists(key);
    } catch (error) {
      console.error("Redis EXISTS error:", error);
      throw error;
    }
  },

  async set(key, value) {
    try {
      return await redisClient.set(key, JSON.stringify(value));
    } catch (error) {
      console.error("Redis SET error:", error);
      throw error;
    }
  },

  async keys(pattern) {
    try {
      return await redisClient.keys(pattern);
    } catch (error) {
      console.error("Redis KEYS error:", error);
      throw error;
    }
  },

  async incr(key) {
    try {
      return await redisClient.incr(key);
    } catch (error) {
      console.error("Redis INCR error:", error);
      throw error;
    }
  },

  async expire(key, seconds) {
    try {
      return await redisClient.expire(key, seconds);
    } catch (error) {
      console.error("Redis EXPIRE error:", error);
      throw error;
    }
  },
};

module.exports = { redisClient, redisUtils };
