import axios from "axios";

const REPO  = import.meta.env.VITE_REPO_SERVICE         || "http://localhost:5001";
const AI    = import.meta.env.VITE_AI_SERVICE            || "http://localhost:5002";
const METRICS = import.meta.env.VITE_METRICS_SERVICE     || "http://localhost:5003";
const NOTIFY  = import.meta.env.VITE_NOTIFICATION_SERVICE || "http://localhost:5004";
const INSIGHT = import.meta.env.VITE_INSIGHT_SERVICE     || "http://localhost:5005";

const handle = (promise) =>
  promise.then((r) => r.data).catch((e) => {
    const msg = e.response?.data?.error || e.message || "Request failed";
    throw new Error(msg);
  });

// ── Repo Service ─────────────────────────────────────────────
export const repoAPI = {
  getUserRepos: (username) => handle(axios.get(`${REPO}/api/repos/${username}`)),
  getCommits: (owner, repo) =>
    handle(axios.get(`${REPO}/api/commits`, { params: { owner, repo } })),
  getPulls: (owner, repo, state = "open") =>
    handle(axios.get(`${REPO}/api/pulls`, { params: { owner, repo, state } })),
  getCommitFiles: (owner, repo, sha) =>
    handle(axios.get(`${REPO}/api/commits/${owner}/${repo}/${sha}/files`)),
  health: () => handle(axios.get(`${REPO}/health`)),
};

// ── AI Review Service ─────────────────────────────────────────
export const aiAPI = {
  reviewCommit: (payload) => handle(axios.post(`${AI}/api/review`, payload)),
  reviewSnippet: (codeSnippet) =>
    handle(axios.post(`${AI}/api/review/snippet`, { codeSnippet })),
  getStatus: () => handle(axios.get(`${AI}/api/review/status`)),
  health: () => handle(axios.get(`${AI}/health`)),
};

// ── Metrics Service ───────────────────────────────────────────
export const metricsAPI = {
  getMetrics: () => handle(axios.get(`${METRICS}/api/metrics`)),
  getCommits: () => handle(axios.get(`${METRICS}/api/metrics/commits`)),
  getReviews: () => handle(axios.get(`${METRICS}/api/metrics/reviews`)),
  health: () => handle(axios.get(`${METRICS}/health`)),
};

// ── Notification Service ──────────────────────────────────────
export const notifyAPI = {
  getLog: () => handle(axios.get(`${NOTIFY}/api/notify/log`)),
  getStatus: () => handle(axios.get(`${NOTIFY}/api/notify/status`)),
  send: (payload) => handle(axios.post(`${NOTIFY}/api/notify`, payload)),
  health: () => handle(axios.get(`${NOTIFY}/health`)),
};

// ── Insight Service ───────────────────────────────────────────
export const insightAPI = {
  getInsights: () => handle(axios.get(`${INSIGHT}/api/insights`)),
  getHealth: () => handle(axios.get(`${INSIGHT}/api/insights/health`)),
};
