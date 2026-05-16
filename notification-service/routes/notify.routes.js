import express from "express";
import { receiveNotification, sendEmail, getNotificationLog, getStatus } from "../controllers/notify.controller.js";

const router = express.Router();

// Frontend calls these exact paths:
router.post("/notify", receiveNotification);          // POST /api/notify
router.post("/notify/email", sendEmail);              // POST /api/notify/email
router.get("/notify/log", getNotificationLog);        // GET  /api/notify/log
router.get("/notify/status", getStatus);              // GET  /api/notify/status

export default router;
