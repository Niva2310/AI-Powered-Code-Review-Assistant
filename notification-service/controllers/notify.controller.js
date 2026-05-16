import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

// In-memory log — survives as long as the service is running
const notificationLog = [];
const MAX_LOG = 200;

const addToLog = (n) => {
  notificationLog.unshift({ ...n, timestamp: new Date().toISOString() });
  if (notificationLog.length > MAX_LOG) notificationLog.pop();
};

// Optional: send via EmailJS (only if configured)
const trySendEmail = async (to, subject, message) => {
  const { EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY } = process.env;
  if (!EMAILJS_SERVICE_ID || EMAILJS_SERVICE_ID === "service_xxx") return false;
  try {
    await axios.post("https://api.emailjs.com/api/v1.0/email/send", {
      service_id: EMAILJS_SERVICE_ID,
      template_id: EMAILJS_TEMPLATE_ID,
      user_id: EMAILJS_PUBLIC_KEY,
      template_params: { to, subject, message },
    }, { headers: { "Content-Type": "application/json" }, timeout: 8000 });
    return true;
  } catch (err) {
    console.warn("EmailJS send failed:", err.message);
    return false;
  }
};

// POST /api/notify — unified handler (called by ai-review-service)
export const receiveNotification = async (req, res) => {
  const { to, subject, message, repo, commit_id } = req.body || {};
  const channels = ["log"];

  const notification = {
    subject: subject || "CodeGuardian Notification",
    message: typeof message === "string" ? message : JSON.stringify(message),
    repo: repo || null,
    commit_id: commit_id || null,
    to: to || null,
    channels,
  };

  addToLog(notification);

  // Try email if recipient given
  if (to) {
    const sent = await trySendEmail(to, notification.subject, notification.message);
    if (sent) channels.push("email");
  }

  notification.channels = channels;
  console.log(`🔔 Notification logged: ${notification.subject}`);
  return res.json({ success: true, channels });
};

// POST /api/notify/email — explicit email endpoint
export const sendEmail = async (req, res) => {
  const { to, subject, message } = req.body;
  if (!to || !subject) return res.status(400).json({ error: "to and subject are required" });
  const sent = await trySendEmail(to, subject, message || "");
  if (sent) {
    addToLog({ subject, message, to, channels: ["email"] });
    return res.json({ success: true });
  }
  return res.status(503).json({ error: "EmailJS not configured — add EMAILJS_* to notification-service/.env" });
};

// GET /api/notify/log — notification history (what frontend Notifications page reads)
export const getNotificationLog = (_, res) => res.json(notificationLog);

// GET /api/notify/status — which channels are active
export const getStatus = (_, res) => {
  const emailOk = !!(process.env.EMAILJS_SERVICE_ID && process.env.EMAILJS_SERVICE_ID !== "service_xxx");
  res.json({
    service: "notification-service",
    channels: { log: true, email: emailOk, sns: false },
    logCount: notificationLog.length,
  });
};
