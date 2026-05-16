import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const NOTIFY_URL = process.env.NOTIFICATION_SERVICE_URL || "http://localhost:5004/api/notify";

export const notify = async (payload) => {
  try {
    await axios.post(NOTIFY_URL, payload, { timeout: 4000 });
  } catch (err) {
    // Non-fatal — notification service may not be running
    console.warn("⚠️  Could not send notification:", err.message);
  }
};
