import React, { useState, useEffect } from "react";
import { aiAPI } from "../services/api.js";

const EXAMPLE_CODE = `// Example: Express route handler with issues
app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const query = "SELECT * FROM users WHERE username = '" + username + "'";
  const user = await db.query(query);
  if (user && user.password === password) {
    res.json({ token: user.id });
  }
});`;

function ScoreRing({ score }) {
  const cls = score >= 75 ? "high" : score >= 50 ? "medium" : "low";
  return <div className={`score-ring ${cls}`}>{score}</div>;
}

function ReviewOutput({ result, loading }) {
  if (loading) {
    return (
      <div className="card" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: 40 }}>
        <div className="spinner"><span className="loading-dot" /><span className="loading-dot" /><span className="loading-dot" /></div>
        <span style={{ color: "var(--text-2)", fontSize: "0.85rem" }}>AI is reviewing your code…</span>
      </div>
    );
  }
  if (!result) return null;

  const { score, summary, issues, suggestions, source, reviewedAt } = result;

  return (
    <div className="card fade-in" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <ScoreRing score={score || 0} />
          <div>
            <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>Review Complete</div>
            <div style={{ fontSize: "0.75rem", color: "var(--text-2)", fontFamily: "var(--font-mono)" }}>
              {new Date(reviewedAt).toLocaleTimeString()} · via {source || "ai"}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {source === "mock" && <span className="badge badge-amber">Mock Mode</span>}
          {source === "gemini" && <span className="badge badge-purple">Gemini AI</span>}
          <span className="badge badge-blue">Score: {score}/100</span>
        </div>
      </div>

      {/* Summary */}
      {summary && (
        <div>
          <div className="section-title">Summary</div>
          <p style={{ fontSize: "0.875rem", color: "var(--text-1)", lineHeight: 1.7 }}>{summary}</p>
        </div>
      )}

      {/* Issues */}
      {issues && issues.length > 0 && (
        <div>
          <div className="section-title">Issues Found ({issues.length})</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {issues.map((issue, i) => (
              <div key={i} style={{
                display: "flex", gap: 10, alignItems: "flex-start",
                background: "rgba(255,95,109,0.06)", border: "1px solid rgba(255,95,109,0.2)",
                borderRadius: 6, padding: "10px 12px"
              }}>
                <span style={{ color: "var(--accent-red)", fontSize: "0.9rem", flexShrink: 0, marginTop: 1 }}>⚠</span>
                <span style={{ fontSize: "0.875rem", color: "var(--text-1)", lineHeight: 1.6 }}>{issue}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Suggestions */}
      {suggestions && suggestions.length > 0 && (
        <div>
          <div className="section-title">Suggestions ({suggestions.length})</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {suggestions.map((s, i) => (
              <div key={i} style={{
                display: "flex", gap: 10, alignItems: "flex-start",
                background: "rgba(61,220,132,0.06)", border: "1px solid rgba(61,220,132,0.2)",
                borderRadius: 6, padding: "10px 12px"
              }}>
                <span style={{ color: "var(--accent-green)", fontSize: "0.9rem", flexShrink: 0, marginTop: 1 }}>✓</span>
                <span style={{ fontSize: "0.875rem", color: "var(--text-1)", lineHeight: 1.6 }}>{s}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Raw text fallback */}
      {!summary && !issues?.length && result.review && (
        <div>
          <div className="section-title">Review</div>
          <pre style={{
            background: "var(--bg-2)", borderRadius: 6, padding: "14px 16px",
            fontSize: "0.82rem", color: "var(--text-1)", whiteSpace: "pre-wrap",
            lineHeight: 1.7, border: "1px solid var(--border)", fontFamily: "var(--font-mono)"
          }}>{result.review}</pre>
        </div>
      )}
    </div>
  );
}

export default function CodeReview() {
  const [mode, setMode] = useState("snippet"); // "snippet" | "commit"
  const [code, setCode] = useState(EXAMPLE_CODE);
  const [commitId, setCommitId] = useState("");
  const [repo, setRepo] = useState("");
  const [developer, setDeveloper] = useState("");
  const [fileDiff, setFileDiff] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [aiStatus, setAiStatus] = useState(null);

  useEffect(() => {
    aiAPI.getStatus().then(setAiStatus).catch(() => {});
  }, []);

  const runSnippetReview = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const data = await aiAPI.reviewSnippet(code);
      setResult({ ...data, score: 75, source: "gemini", reviewedAt: data.reviewedAt });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const runCommitReview = async () => {
    if (!commitId.trim() || !repo.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const files = fileDiff.trim()
        ? [{ path: "code.js", diff: fileDiff }]
        : [{ path: "unknown.js", diff: "// No diff provided" }];
      const data = await aiAPI.reviewCommit({
        repo,
        commit_id: commitId,
        developer: developer || "unknown",
        files,
      });
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fade-in">
      {/* AI Status banner */}
      {aiStatus && (
        <div style={{
          marginBottom: 16, padding: "10px 14px", borderRadius: "var(--radius)",
          background: aiStatus.configured ? "rgba(61,220,132,0.08)" : "rgba(245,166,35,0.08)",
          border: `1px solid ${aiStatus.configured ? "rgba(61,220,132,0.25)" : "rgba(245,166,35,0.25)"}`,
          display: "flex", alignItems: "center", gap: 10, fontSize: "0.85rem"
        }}>
          <span>{aiStatus.configured ? "✦" : "⚠"}</span>
          <span style={{ color: aiStatus.configured ? "var(--accent-green)" : "var(--accent-amber)" }}>
            AI Mode: <strong>{aiStatus.mode}</strong>
            {!aiStatus.configured && " — set GEMINI_API_KEY in ai-review-service/.env for live reviews"}
          </span>
        </div>
      )}

      {/* Mode toggle */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {[
          { key: "snippet", label: "Quick Snippet Review" },
          { key: "commit",  label: "Commit Review" },
        ].map(({ key, label }) => (
          <button key={key} onClick={() => { setMode(key); setResult(null); setError(""); }}
            className={`btn ${mode === key ? "btn-primary" : "btn-ghost"}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="two-col" style={{ alignItems: "start" }}>
        {/* Input panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {mode === "snippet" ? (
            <div className="card">
              <div className="section-title">Paste Code Snippet</div>
              <textarea
                className="input"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                rows={18}
                style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem", resize: "vertical", lineHeight: 1.6 }}
                placeholder="Paste any code here…"
              />
              <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                <button className="btn btn-primary" onClick={runSnippetReview} disabled={loading || !code.trim()}>
                  {loading ? "Reviewing…" : "✦ Review Code"}
                </button>
                <button className="btn btn-ghost" onClick={() => setCode(EXAMPLE_CODE)}>
                  Load Example
                </button>
                <button className="btn btn-ghost" onClick={() => { setCode(""); setResult(null); }}>
                  Clear
                </button>
              </div>
            </div>
          ) : (
            <div className="card">
              <div className="section-title">Commit Details</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div>
                  <label className="label">Repository Name *</label>
                  <input className="input" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="e.g. my-app" />
                </div>
                <div>
                  <label className="label">Commit ID *</label>
                  <input className="input mono" value={commitId} onChange={(e) => setCommitId(e.target.value)} placeholder="e.g. abc1234" />
                </div>
                <div>
                  <label className="label">Developer (optional)</label>
                  <input className="input" value={developer} onChange={(e) => setDeveloper(e.target.value)} placeholder="e.g. john.doe" />
                </div>
                <div>
                  <label className="label">File Diff / Code (optional)</label>
                  <textarea
                    className="input"
                    value={fileDiff}
                    onChange={(e) => setFileDiff(e.target.value)}
                    rows={10}
                    style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem", resize: "vertical" }}
                    placeholder="Paste the diff or code changes here…"
                  />
                </div>
                <button className="btn btn-primary" onClick={runCommitReview}
                  disabled={loading || !commitId.trim() || !repo.trim()}>
                  {loading ? "Reviewing…" : "✦ Review Commit"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Output panel */}
        <div>
          {error && (
            <div className="error-box" style={{ marginBottom: 12 }}>⚠ {error}</div>
          )}
          {!result && !loading && !error && (
            <div className="card empty-state">
              <span className="empty-icon">✦</span>
              <p>Your AI-powered review will appear here</p>
              <p style={{ marginTop: 8, fontSize: "0.8rem" }}>
                {mode === "snippet" ? "Paste code on the left and click Review" : "Fill in commit details and click Review Commit"}
              </p>
            </div>
          )}
          <ReviewOutput result={result} loading={loading} />
        </div>
      </div>
    </div>
  );
}
