import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const METRICS_URL = process.env.METRICS_SERVICE_URL || "http://localhost:5003/api/metrics";

export const pushMetric = async (metric) => {
  try {
    await axios.post(METRICS_URL, metric, { timeout: 4000 });
  } catch (err) {
    // Non-fatal — metrics service may not be running
    console.warn("⚠️  Could not push metric:", err.message);
  }
};
