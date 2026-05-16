import React, { useState, useEffect, useCallback } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend
} from "recharts";
import { metricsAPI } from "../services/api.js";

const COLORS = ["#3ddc84", "#4a9eff", "#f5a623", "#b57bf7", "#ff5f6d", "#50e3c2"];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "var(--bg-2)", border: "1px solid var(--border)",
      borderRadius: 6, padding: "8px 12px", fontSize: "0.8rem"
    }}>
      <p style={{ color: "var(--text-2)", marginBottom: 4 }}>{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
};

function ScoreRing({ score }) {
  const cls = !score ? "medium" : score >= 75 ? "high" : score >= 50 ? "medium" : "low";
  return <div className={`score-ring ${cls}`}>{score ?? "—"}</div>;
}

function timeAgo(dateStr) {
  if (!dateStr) return "—";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function MetricsDashboard() {
  const [data, setData] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [metrics, reviewList] = await Promise.all([
        metricsAPI.getMetrics(),
        metricsAPI.getReviews(),
      ]);
      setData(metrics);
      setReviews(reviewList);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return (
    <div className="spinner" style={{ paddingTop: 60 }}>
      <span className="loading-dot" /><span className="loading-dot" /><span className="loading-dot" />
    </div>
  );

  if (error) return (
    <div className="error-box">⚠ Could not load metrics: {error}</div>
  );

  const summary = data?.summary || {};
  const devStats = data?.developerStats || [];
  const repoStats = data?.repoStats || [];
  const recentReviews = data?.recentReviews || reviews.slice(0, 10);

  // Chart data prep
  const devChartData = devStats.slice(0, 8).map((d) => ({
    name: d.developer?.split("@")[0]?.slice(0, 12) || "unknown",
    commits: d.total_commits || 0,
    score: d.avg_score || 0,
    issues: d.total_issues || 0,
  }));

  const repoChartData = repoStats.slice(0, 6).map((r) => ({
    name: r.repo?.slice(0, 14) || "unknown",
    commits: r.total_commits || 0,
    contributors: r.contributors || 0,
    score: r.avg_review_score || 0,
  }));

  const scoreDistribution = [
    { name: "Excellent (90+)", value: recentReviews.filter((r) => r.score >= 90).length },
    { name: "Good (75–89)",    value: recentReviews.filter((r) => r.score >= 75 && r.score < 90).length },
    { name: "Fair (50–74)",    value: recentReviews.filter((r) => r.score >= 50 && r.score < 75).length },
    { name: "Poor (<50)",      value: recentReviews.filter((r) => r.score < 50 && r.score > 0).length },
  ].filter((d) => d.value > 0);

  const hasData = devStats.length > 0 || recentReviews.length > 0;

  return (
    <div className="fade-in">
      {/* Summary stats */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-label">Total Commits</div>
          <div className="stat-value blue">{summary.total_commits ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pull Requests</div>
          <div className="stat-value purple">{summary.total_prs ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Reviews Run</div>
          <div className="stat-value green">{summary.total_reviews ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Review Score</div>
          <div className="stat-value amber">{summary.avg_score ?? "—"}</div>
          <div className="stat-sub">out of 100</div>
        </div>
      </div>

      {!hasData ? (
        <div className="card empty-state">
          <span className="empty-icon">▦</span>
          <p>No metrics yet — run a code review to start collecting data</p>
          <p style={{ marginTop: 8, fontSize: "0.8rem", color: "var(--text-2)" }}>
            Go to Code Review → submit a review → come back here
          </p>
        </div>
      ) : (
        <>
          {/* Charts row */}
          <div className="two-col" style={{ marginBottom: 16 }}>
            {devChartData.length > 0 && (
              <div className="card">
                <div className="section-title">Commits by Developer</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={devChartData} margin={{ top: 4, right: 8, left: -20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" tick={{ fill: "var(--text-2)", fontSize: 11 }} angle={-35} textAnchor="end" />
                    <YAxis tick={{ fill: "var(--text-2)", fontSize: 11 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="commits" fill="#4a9eff" radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {scoreDistribution.length > 0 ? (
              <div className="card">
                <div className="section-title">Score Distribution</div>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={scoreDistribution} cx="50%" cy="50%" outerRadius={80}
                      dataKey="value" label={({ name, value }) => `${name}: ${value}`}
                      labelLine={false}>
                      {scoreDistribution.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Legend wrapperStyle={{ fontSize: "0.75rem", color: "var(--text-2)" }} />
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : devChartData.length > 0 && (
              <div className="card">
                <div className="section-title">Avg Review Score by Developer</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={devChartData} margin={{ top: 4, right: 8, left: -20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" tick={{ fill: "var(--text-2)", fontSize: 11 }} angle={-35} textAnchor="end" />
                    <YAxis tick={{ fill: "var(--text-2)", fontSize: 11 }} domain={[0, 100]} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="score" fill="#3ddc84" radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Developer stats table */}
          {devStats.length > 0 && (
            <div className="card" style={{ marginBottom: 16 }}>
              <div className="section-title">Developer Breakdown</div>
              <div style={{ overflowX: "auto" }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Developer</th>
                      <th>Commits</th>
                      <th>PRs</th>
                      <th>Avg Score</th>
                      <th>Total Issues</th>
                    </tr>
                  </thead>
                  <tbody>
                    {devStats.map((d, i) => (
                      <tr key={i}>
                        <td style={{ fontWeight: 500 }}>{d.developer || "—"}</td>
                        <td className="mono" style={{ color: "var(--accent-blue)" }}>{d.total_commits ?? 0}</td>
                        <td className="mono" style={{ color: "var(--accent-purple)" }}>{d.total_prs ?? 0}</td>
                        <td><ScoreRing score={d.avg_score ? Math.round(d.avg_score) : null} /></td>
                        <td className="mono" style={{ color: d.total_issues > 5 ? "var(--accent-red)" : "var(--text-1)" }}>
                          {d.total_issues ?? 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Recent reviews table */}
          {recentReviews.length > 0 && (
            <div className="card">
              <div className="section-title">Recent Reviews</div>
              <div style={{ overflowX: "auto" }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Commit</th>
                      <th>Repo</th>
                      <th>Developer</th>
                      <th>Score</th>
                      <th>Issues</th>
                      <th>When</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentReviews.map((r, i) => (
                      <tr key={i}>
                        <td className="mono" style={{ color: "var(--accent-blue)", fontSize: "0.8rem" }}>
                          {(r.commit_id || "").slice(0, 8)}
                        </td>
                        <td style={{ color: "var(--text-1)" }}>{r.repo || "—"}</td>
                        <td style={{ color: "var(--text-1)" }}>{r.developer || "—"}</td>
                        <td><ScoreRing score={r.score} /></td>
                        <td className="mono" style={{ color: r.issues_count > 3 ? "var(--accent-red)" : "var(--text-1)" }}>
                          {r.issues_count ?? 0}
                        </td>
                        <td style={{ color: "var(--text-2)", fontFamily: "var(--font-mono)", fontSize: "0.78rem" }}>
                          {timeAgo(r.reviewed_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      <div style={{ marginTop: 16, textAlign: "right" }}>
        <button className="btn btn-ghost" onClick={load} style={{ fontSize: "0.8rem" }}>
          ↻ Refresh
        </button>
      </div>
    </div>
  );
}
