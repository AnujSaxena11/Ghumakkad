import { Router } from "express";
import authMiddleware from "../middlewares/authMiddleware.js";
import csrfProtection from "../middlewares/csrfProtection.js";
import {
  getNotifications,
  sendJoinRequest,
  respondToRequest,
  dismissNotification,
  clearNotifications,
  markAllRead,
} from "./notification.controller.js";

const router = Router();

// All notification routes require authenticated user
router.use(csrfProtection);
router.use(authMiddleware);

router.get("/", getNotifications);
router.post("/request", sendJoinRequest);
router.patch("/:id/respond", respondToRequest);
router.delete("/:id", dismissNotification);
router.post("/clear", clearNotifications);
router.patch("/mark-all-read", markAllRead);

export default router;
