import "dotenv/config";
import { createServer } from "node:http";
import express from "express";
const app = express();
import cors from "cors";
import cookieParser from "cookie-parser";
import passport from "passport";
import initializePassport from "./config/passport.js";
import { connectRedis } from "./config/redis.js";
import { connectDB, sequelize } from "./config/db.js";
import initializeSocketServer from "./config/socketServer.js";
import errorHandler from "./middlewares/errorHandler.js";
import authRoutes from "./authModule/auth.route.js";
import tripRoutes from "./tripModule/trip.route.js";
import requestRoutes from "./tripModule/request.route.js";
import socialRoutes from "./socialModule/social.route.js";
import documentRoutes from "./documentModule/document.route.js";
import chatRoutes from "./chatModule/chat.route.js";
import expenseRoutes from "./expenseModule/expense.route.js";
import tripPhotoRoutes from "./tripPhotoModule/tripPhoto.route.js";
import notificationRoutes from "./notificationModule/notification.route.js";
import agentRoutes from "./agentModule/agent.route.js";
import aiTripRoutes from "./agentModule/aiTrip.route.js";

if(process.env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use(express.json());
app.use(cookieParser());

const corsOptions = {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-csrf-token"],
    credentials: true
};

app.use(cors(corsOptions));

app.use(passport.initialize());
initializePassport(passport);

const port = process.env.PORT || 8080;

const startServer = async () => {
    try {
    await connectDB();
    sequelize.sync({ alter: true })
        .then(() => console.log("Database synchronized successfully"))
        .catch((error) => console.error("Error synchronizing the database:", error));
    await connectRedis();

    app.use("/api/auth", authRoutes);
    app.use("/api/trip", tripRoutes);
    app.use('/api/request', requestRoutes);
    app.use("/api/social", socialRoutes);
    app.use("/api/document", documentRoutes);
    app.use("/api/chat", chatRoutes);
    app.use("/api/expense", expenseRoutes);
    app.use("/api/trip-photos", tripPhotoRoutes);
    app.use("/api/notifications", notificationRoutes);
    app.use("/api/agent", agentRoutes);
    app.use("/api/trips", aiTripRoutes);

    // AI Multi-Agent Health & Diagnostics
    app.get("/api/health", (req, res) => {
        return res.status(200).json({
            status: "healthy",
            service: "Ghummakad + TripFriend AI Multi-Agent Engine",
            groqModel: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
            agents: [
                "AgentScout (Destination Discovery)",
                "AgentVoyager (Multi-Option Itinerary Architect)",
                "AgentConcierge (Stays & Mobility)",
                "AgentPacker (Climate & Smart Packing)",
                "AgentFinancier (Budget Estimator & Optimizer)",
                "AgentBooker (Autonomous Hotel Matcher & Reservation)",
                "TripFriend Chat Co-pilot"
            ],
            timestamp: new Date().toISOString()
        });
    });

    // Root route: Auto-redirect browsers to frontend or return API status JSON
    app.get("/", (req, res) => {
        if (req.accepts("html")) {
            return res.redirect(process.env.FRONTEND_URL || "http://localhost:5173");
        }
        res.json({
            name: "Ghumakkad Tourism Recommendation & Expedition API",
            status: "online",
            frontend: process.env.FRONTEND_URL || "http://localhost:5173"
        });
    });

    app.use(errorHandler);

    const server = createServer(app);
    initializeSocketServer(server);

    server.listen(port, () => {
        console.log(`Server is running on port ${port}`);
    });

    } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
    }
};

startServer();