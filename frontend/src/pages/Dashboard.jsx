import React, { useState, useEffect, useCallback } from "react";
import { insightAPI, metricsAPI } from "../services/api.js";

const SERVICE_DEFS = [
  { name: "repo-service",         port: 5001, icon: "◫", label: "Repo",          color: "blue" },
  { name: "ai-review-service",    port: 5002, icon: "✦", label: "AI Review",     color: "purple" },
  { name: "metrics-service",      port: 5003, icon: "▦", label: "Metrics",       color: "green" },
  { name: "notification-service", port: 5004, icon: "◎", label: "Notifications", color: "amber" },
  { name: "insight-service",      port: 5005, icon: "⬡", label: "Insights",      color: "blue" },
];

function ServiceCard({ def, healthy, details }) {
  return (
    <div className="card service-card" style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
      <div className={`service-icon-wrap color-${def.color}`}>
        <span>{def.icon}</span>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
          <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>{def.label}</span>
          <span className={`badge ${healthy ? "badge-green" : "badge-red"}`}>
            {healthy ? "● online" : "● offline"}
          </span>
        </div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.72rem", color: "var(--text-2)" }}>
          localhost:{def.port}
        </div>
        {details && (
          <div style={{ fontSize: "0.75rem", color: "var(--text-2)", marginTop: 4 }}>
            {details.service}
          </div>
        )}
      </div>
    </div>
  );
}

function QuickStat({ label, value, color, sub }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className={`stat-value ${color}`}>{value ?? "—"}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export default function Dashboard() {
  const [health, setHealth] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [healthRes, metricsRes] = await Promise.allSettled([
      insightAPI.getHealth(),
      metricsAPI.getMetrics(),
    ]);
    if (healthRes.status === "fulfilled") setHealth(healthRes.value);
    if (metricsRes.status === "fulfilled") setMetrics(metricsRes.value);
    setLastRefresh(new Date().toLocaleTimeString());
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const services = health?.services || SERVICE_DEFS.map((d) => ({ name: d.name, healthy: false }));
  const onlineCount = services.filter((s) => s.healthy).length;
  const summary = metrics?.summary || {};

  return (
    <div className="fade-in">
      {/* Stats row */}
      <div className="stats-row">
        <QuickStat label="Services Online" value={`${onlineCount}/${SERVICE_DEFS.length}`}
          color={onlineCount === SERVICE_DEFS.length ? "green" : onlineCount > 2 ? "amber" : "red"}
          sub="microservices" />
        <QuickStat label="Total Commits" value={summary.total_commits ?? 0} color="blue" sub="tracked" />
        <QuickStat label="Total Reviews" value={summary.total_reviews ?? 0} color="purple" sub="AI reviews run" />
        <QuickStat label="Avg. Score" value={summary.avg_score ? `${summary.avg_score}` : "—"} color="green" sub="code quality" />
        <QuickStat label="Pull Requests" value={summary.total_prs ?? 0} color="amber" sub="tracked" />
      </div>

      {/* Service health grid */}
      <div className="section-title">Service Health</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 12, marginBottom: 24 }}>
        {SERVICE_DEFS.map((def) => {
          const svc = services.find((s) => s.name === def.name);
          return (
            <ServiceCard key={def.name} def={def} healthy={svc?.healthy ?? false} details={svc?.details} />
          );
        })}
      </div>

      {/* Info + refresh */}
      <div className="two-col">
        <div className="card">
          <div className="section-title">About CodeGuardian</div>
          <p style={{ fontSize: "0.875rem", color: "var(--text-1)", lineHeight: 1.8 }}>
            CodeGuardian is an AI-powered DevOps assistant that automates code reviews,
            tracks software quality metrics, and provides real-time insights — all powered
            by Google Gemini and a microservices architecture.
          </p>
          <div style={{ marginTop: 16, display: "flex", flexWrap: "wrap", gap: 8 }}>
            {["React.js","Node.js","Express","Gemini AI","SQLite","REST APIs"].map((t) => (
              <span key={t} className="badge badge-blue">{t}</span>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="section-title">Quick Guide</div>
          <ol style={{ paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: 10 }}>
            {[
              ["Repositories", "Browse GitHub repos, commits, and pull requests"],
              ["Code Review", "Paste any code snippet or review a commit with AI"],
              ["Metrics", "See developer stats and review history"],
              ["Notifications", "View the notification log from all services"],
            ].map(([page, desc]) => (
              <li key={page} style={{ fontSize: "0.875rem", color: "var(--text-1)" }}>
                <strong style={{ color: "var(--accent-green)" }}>{page}</strong> — {desc}
              </li>
            ))}
          </ol>
        </div>
      </div>

      {lastRefresh && (
        <div style={{ marginTop: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: "0.75rem", color: "var(--text-2)", fontFamily: "var(--font-mono)" }}>
            Last refresh: {lastRefresh}
          </span>
          <button className="btn btn-ghost" onClick={load} disabled={loading} style={{ fontSize: "0.8rem", padding: "5px 12px" }}>
            {loading ? "Refreshing…" : "↻ Refresh"}
          </button>
        </div>
      )}
    </div>
  );
}
