import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const AI_URL      = process.env.AI_SERVICE_URL  || "http://localhost:5002";
const METRICS_URL = process.env.METRICS_URL     || "http://localhost:5003";
const NOTIFY_URL  = "http://localhost:5004";
const REPO_URL    = "http://localhost:5001";

const safeGet = async (url, label) => {
  try {
    const res = await axios.get(url, { timeout: 4000 });
    return { data: res.data, ok: true };
  } catch (err) {
    console.warn(`⚠️  ${label} unreachable: ${err.message}`);
    return { data: null, ok: false, error: err.message };
  }
};

// GET /api/insights — aggregated dashboard data
export const getInsights = async (_, res) => {
  const [aiStatus, metricsData, notifyStatus] = await Promise.all([
    safeGet(`${AI_URL}/api/review/status`, "ai-review-service"),
    safeGet(`${METRICS_URL}/api/metrics`, "metrics-service"),
    safeGet(`${NOTIFY_URL}/api/notify/status`, "notification-service"),
  ]);

  res.json({
    generatedAt: new Date().toISOString(),
    aiStatus: aiStatus.data,
    metrics: metricsData.data,
    notificationStatus: notifyStatus.data,
    errors: {
      ai: aiStatus.error || null,
      metrics: metricsData.error || null,
      notify: notifyStatus.error || null,
    },
  });
};

// GET /api/insights/health — ping all services
export const getServiceHealth = async (_, res) => {
  const services = [
    { name: "repo-service",         url: `${REPO_URL}/health` },
    { name: "ai-review-service",    url: `${AI_URL}/health` },
    { name: "metrics-service",      url: `${METRICS_URL}/health` },
    { name: "notification-service", url: `${NOTIFY_URL}/health` },
    { name: "insight-service",      url: "http://localhost:5005/health" },
  ];

  const results = await Promise.all(
    services.map(async (s) => {
      const r = await safeGet(s.url, s.name);
      return { name: s.name, healthy: r.ok, details: r.data };
    })
  );

  const allHealthy = results.every(r => r.healthy);
  res.status(allHealthy ? 200 : 207).json({ allHealthy, services: results });
};
