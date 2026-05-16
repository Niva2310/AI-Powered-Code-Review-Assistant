import React, { useState, useEffect, useCallback } from "react";
import { notifyAPI } from "../services/api.js";

function timeAgo(dateStr) {
  if (!dateStr) return "—";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 2) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function ChannelBadge({ channel }) {
  const map = {
    log:   { cls: "badge-blue",   icon: "◎" },
    email: { cls: "badge-green",  icon: "✉" },
    sns:   { cls: "badge-purple", icon: "▲" },
    slack: { cls: "badge-amber",  icon: "⌘" },
  };
  const { cls, icon } = map[channel] || { cls: "badge-blue", icon: "●" };
  return <span className={`badge ${cls}`}>{icon} {channel}</span>;
}

function NotificationRow({ n, onExpand, expanded }) {
  return (
    <div className="card notif-row fade-in" style={{ padding: 0, overflow: "hidden" }}>
      <div
        style={{
          display: "flex", alignItems: "center", gap: 12, padding: "12px 16px",
          cursor: "pointer", transition: "background 0.12s"
        }}
        onClick={onExpand}
      >
        <div style={{
          width: 8, height: 8, borderRadius: "50%", flexShrink: 0,
          background: "var(--accent-green)", boxShadow: "0 0 6px var(--accent-green)"
        }} />

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: "0.875rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {n.subject || "Notification"}
          </div>
          <div style={{ fontSize: "0.75rem", color: "var(--text-2)", marginTop: 2, display: "flex", gap: 10 }}>
            {n.repo && <span>repo: <strong style={{ color: "var(--text-1)" }}>{n.repo}</strong></span>}
            {n.commit_id && <span>commit: <span className="mono" style={{ color: "var(--accent-blue)" }}>{n.commit_id?.slice(0, 8)}</span></span>}
          </div>
        </div>

        <div style={{ display: "flex", gap: 6, flexShrink: 0, alignItems: "center" }}>
          {(n.channels || ["log"]).map((ch) => <ChannelBadge key={ch} channel={ch} />)}
          <span style={{ fontSize: "0.72rem", color: "var(--text-2)", fontFamily: "var(--font-mono)", marginLeft: 4 }}>
            {timeAgo(n.timestamp)}
          </span>
          <span style={{ color: "var(--text-2)", fontSize: "0.8rem", marginLeft: 4 }}>
            {expanded ? "▲" : "▼"}
          </span>
        </div>
      </div>

      {expanded && n.message && (
        <div style={{
          padding: "0 16px 14px 36px",
          fontSize: "0.82rem", color: "var(--text-1)", lineHeight: 1.7,
          borderTop: "1px solid var(--border)", paddingTop: 12,
        }}>
          <pre style={{ whiteSpace: "pre-wrap", fontFamily: "var(--font-sans)", margin: 0 }}>
            {n.message}
          </pre>
          {n.timestamp && (
            <div style={{ marginTop: 8, fontFamily: "var(--font-mono)", fontSize: "0.72rem", color: "var(--text-2)" }}>
              {new Date(n.timestamp).toLocaleString()}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Notifications() {
  const [log, setLog] = useState([]);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [filter, setFilter] = useState("all");

  // Test notification form
  const [showForm, setShowForm] = useState(false);
  const [testSubject, setTestSubject] = useState("Test Notification");
  const [testMessage, setTestMessage] = useState("This is a test notification from CodeGuardian.");
  const [sending, setSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [logData, statusData] = await Promise.all([
        notifyAPI.getLog(),
        notifyAPI.getStatus(),
      ]);
      setLog(logData);
      setStatus(statusData);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  const sendTest = async () => {
    if (!testSubject.trim()) return;
    setSending(true);
    setSendSuccess("");
    try {
      await notifyAPI.send({ subject: testSubject, message: testMessage });
      setSendSuccess("Notification sent!");
      setShowForm(false);
      setTimeout(load, 800);
    } catch (e) {
      setSendSuccess("Error: " + e.message);
    } finally {
      setSending(false);
    }
  };

  const filtered = filter === "all"
    ? log
    : log.filter((n) => (n.channels || []).includes(filter));

  const channelCounts = log.reduce((acc, n) => {
    (n.channels || ["log"]).forEach((ch) => { acc[ch] = (acc[ch] || 0) + 1; });
    return acc;
  }, {});

  return (
    <div className="fade-in">
      {/* Status cards */}
      {status && (
        <div className="stats-row" style={{ marginBottom: 20 }}>
          <div className="stat-card">
            <div className="stat-label">Total Notifications</div>
            <div className="stat-value blue">{log.length}</div>
          </div>
          {Object.entries(status.channels || {}).map(([ch, active]) => (
            <div className="stat-card" key={ch}>
              <div className="stat-label">{ch}</div>
              <div className={`stat-value ${active ? "green" : "red"}`}>
                {active ? "Active" : "Off"}
              </div>
              <div className="stat-sub">{channelCounts[ch] || 0} sent</div>
            </div>
          ))}
        </div>
      )}

      {/* Toolbar */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 6 }}>
          {["all", "log", "email", "sns"].map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`btn ${filter === f ? "btn-primary" : "btn-ghost"}`}
              style={{ padding: "5px 12px", fontSize: "0.8rem", textTransform: "capitalize" }}>
              {f}{f !== "all" && channelCounts[f] ? ` (${channelCounts[f]})` : ""}
            </button>
          ))}
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <button className="btn btn-ghost" onClick={() => setShowForm(!showForm)}
            style={{ fontSize: "0.8rem" }}>
            {showForm ? "Cancel" : "+ Send Test"}
          </button>
          <button className="btn btn-ghost" onClick={load} style={{ fontSize: "0.8rem" }}>
            ↻ Refresh
          </button>
        </div>
      </div>

      {/* Test notification form */}
      {showForm && (
        <div className="card fade-in" style={{ marginBottom: 16 }}>
          <div className="section-title">Send Test Notification</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div>
              <label className="label">Subject</label>
              <input className="input" value={testSubject}
                onChange={(e) => setTestSubject(e.target.value)} />
            </div>
            <div>
              <label className="label">Message</label>
              <textarea className="input" value={testMessage}
                onChange={(e) => setTestMessage(e.target.value)}
                rows={3} style={{ resize: "vertical" }} />
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button className="btn btn-primary" onClick={sendTest}
                disabled={sending || !testSubject.trim()}>
                {sending ? "Sending…" : "Send"}
              </button>
              {sendSuccess && (
                <span style={{ fontSize: "0.85rem", color: sendSuccess.startsWith("Error") ? "var(--accent-red)" : "var(--accent-green)" }}>
                  {sendSuccess}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {error && <div className="error-box" style={{ marginBottom: 12 }}>⚠ {error}</div>}

      {/* Notification list */}
      {loading && log.length === 0 ? (
        <div className="spinner"><span className="loading-dot" /><span className="loading-dot" /><span className="loading-dot" /></div>
      ) : filtered.length === 0 ? (
        <div className="card empty-state">
          <span className="empty-icon">◎</span>
          <p>No notifications yet</p>
          <p style={{ marginTop: 8, fontSize: "0.8rem", color: "var(--text-2)" }}>
            Notifications appear here when code reviews complete or builds run
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {filtered.map((n, i) => (
            <NotificationRow
              key={i}
              n={n}
              expanded={expanded === i}
              onExpand={() => setExpanded(expanded === i ? null : i)}
            />
          ))}
        </div>
      )}

      {/* Auto-refresh note */}
      <div style={{ marginTop: 16, fontSize: "0.72rem", color: "var(--text-2)", fontFamily: "var(--font-mono)", textAlign: "right" }}>
        auto-refreshes every 15s
      </div>
    </div>
  );
}
