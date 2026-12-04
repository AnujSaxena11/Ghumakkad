import { createClient } from "redis";

export const redisClient = createClient({
    url: process.env.REDIS_URL || "redis://localhost:6379",
    socket: {
        connectTimeout: 1500,
        reconnectStrategy: () => false,
    },
});

// Suppress unhandled error events so missing Redis doesn't crash the server
redisClient.on("error", () => {});

export const connectRedis = async () => {
    try {
        await redisClient.connect();
        console.log("Redis connected");
    } catch (err) {
        console.warn("Redis not available, skipping:", err.message);
    }
};

export default {
    redisClient,
    connectRedis,
};
