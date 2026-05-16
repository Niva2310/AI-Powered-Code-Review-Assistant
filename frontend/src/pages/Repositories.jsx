import React, { useState } from "react";
import { repoAPI } from "../services/api.js";

function timeAgo(dateStr) {
  if (!dateStr) return "—";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function Spinner() {
  return (
    <div className="spinner">
      <span className="loading-dot" />
      <span className="loading-dot" />
      <span className="loading-dot" />
    </div>
  );
}

function RepoCard({ repo, onSelect, selected }) {
  return (
    <div
      className={`card repo-card ${selected ? "selected" : ""}`}
      onClick={() => onSelect(repo)}
      style={{ cursor: "pointer", transition: "all 0.15s" }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 8 }}>
        <span style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--text-0)" }}>{repo.name}</span>
        <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
          {repo.private && <span className="badge badge-red">private</span>}
          {repo.language && <span className="badge badge-blue">{repo.language}</span>}
        </div>
      </div>
      {repo.description && (
        <p style={{ fontSize: "0.8rem", color: "var(--text-2)", marginBottom: 10, lineHeight: 1.5 }}>
          {repo.description}
        </p>
      )}
      <div style={{ display: "flex", gap: 14, fontSize: "0.75rem", color: "var(--text-2)", fontFamily: "var(--font-mono)" }}>
        <span>★ {repo.stars}</span>
        <span>⑂ {repo.forks}</span>
        <span>◉ {repo.open_issues}</span>
        <span style={{ marginLeft: "auto" }}>{timeAgo(repo.updated_at)}</span>
      </div>
    </div>
  );
}

function CommitRow({ commit }) {
  return (
    <tr>
      <td>
        <a href={commit.url} target="_blank" rel="noreferrer"
          className="mono" style={{ color: "var(--accent-blue)", fontSize: "0.8rem" }}>
          {commit.short_sha}
        </a>
      </td>
      <td style={{ maxWidth: 300 }}>
        <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--text-0)" }}>
          {commit.message?.split("\n")[0]}
        </div>
      </td>
      <td style={{ color: "var(--text-2)" }}>{commit.author}</td>
      <td style={{ color: "var(--text-2)", fontFamily: "var(--font-mono)", fontSize: "0.78rem" }}>
        {timeAgo(commit.date)}
      </td>
    </tr>
  );
}

function PrRow({ pr }) {
  const stateColor = pr.state === "open" ? "badge-green" : pr.merged_at ? "badge-purple" : "badge-red";
  return (
    <tr>
      <td>
        <a href={pr.url} target="_blank" rel="noreferrer"
          style={{ color: "var(--accent-blue)", fontSize: "0.85rem" }}>
          #{pr.number}
        </a>
      </td>
      <td style={{ maxWidth: 300 }}>
        <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {pr.title}
        </div>
      </td>
      <td><span className={`badge ${stateColor}`}>{pr.merged_at ? "merged" : pr.state}</span></td>
      <td style={{ color: "var(--text-2)" }}>{pr.user}</td>
      <td style={{ color: "var(--text-2)", fontFamily: "var(--font-mono)", fontSize: "0.78rem" }}>
        {timeAgo(pr.created_at)}
      </td>
    </tr>
  );
}

export default function Repositories() {
  const [username, setUsername] = useState("");
  const [inputVal, setInputVal] = useState("");
  const [repos, setRepos] = useState([]);
  const [selectedRepo, setSelectedRepo] = useState(null);
  const [tab, setTab] = useState("commits");
  const [commits, setCommits] = useState([]);
  const [pulls, setPulls] = useState([]);
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [prState, setPrState] = useState("open");

  const searchUser = async () => {
    if (!inputVal.trim()) return;
    setLoading(true);
    setError("");
    setRepos([]);
    setSelectedRepo(null);
    try {
      const data = await repoAPI.getUserRepos(inputVal.trim());
      setRepos(data);
      setUsername(inputVal.trim());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const selectRepo = async (repo) => {
    setSelectedRepo(repo);
    setDetailLoading(true);
    setCommits([]);
    setPulls([]);
    setTab("commits");
    try {
      const [c, p] = await Promise.allSettled([
        repoAPI.getCommits(repo.full_name.split("/")[0], repo.name),
        repoAPI.getPulls(repo.full_name.split("/")[0], repo.name, prState),
      ]);
      if (c.status === "fulfilled") setCommits(c.value);
      if (p.status === "fulfilled") setPulls(p.value);
    } catch (e) {
      console.error(e);
    } finally {
      setDetailLoading(false);
    }
  };

  const reloadPrs = async () => {
    if (!selectedRepo) return;
    setDetailLoading(true);
    try {
      const data = await repoAPI.getPulls(
        selectedRepo.full_name.split("/")[0],
        selectedRepo.name,
        prState
      );
      setPulls(data);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="fade-in">
      {/* Search bar */}
      <div className="card" style={{ marginBottom: 20, display: "flex", gap: 10, alignItems: "flex-end" }}>
        <div style={{ flex: 1 }}>
          <label className="label">GitHub Username</label>
          <input
            className="input"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && searchUser()}
            placeholder="e.g. torvalds, facebook, microsoft"
          />
        </div>
        <button className="btn btn-primary" onClick={searchUser} disabled={loading || !inputVal.trim()}>
          {loading ? "Loading…" : "Search"}
        </button>
      </div>

      {error && <div className="error-box" style={{ marginBottom: 16 }}>⚠ {error}</div>}

      {repos.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 16, alignItems: "start" }}>
          {/* Repo list */}
          <div>
            <div className="section-title">{repos.length} repos for {username}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: "70vh", overflowY: "auto" }}>
              {repos.map((r) => (
                <RepoCard
                  key={r.id}
                  repo={r}
                  selected={selectedRepo?.id === r.id}
                  onSelect={selectRepo}
                />
              ))}
            </div>
          </div>

          {/* Detail panel */}
          <div>
            {!selectedRepo ? (
              <div className="card empty-state">
                <span className="empty-icon">←</span>
                <p>Select a repository to view commits and pull requests</p>
              </div>
            ) : (
              <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                {/* Repo header */}
                <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", background: "var(--bg-2)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <a href={selectedRepo.url} target="_blank" rel="noreferrer"
                        style={{ fontWeight: 700, fontSize: "1rem", color: "var(--accent-blue)" }}>
                        {selectedRepo.full_name}
                      </a>
                      {selectedRepo.description && (
                        <p style={{ fontSize: "0.8rem", color: "var(--text-2)", marginTop: 4 }}>
                          {selectedRepo.description}
                        </p>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      {selectedRepo.language && <span className="badge badge-blue">{selectedRepo.language}</span>}
                      <span className="badge badge-green">★ {selectedRepo.stars}</span>
                    </div>
                  </div>
                </div>

                {/* Tabs */}
                <div style={{ display: "flex", borderBottom: "1px solid var(--border)", background: "var(--bg-1)" }}>
                  {["commits", "pulls"].map((t) => (
                    <button key={t} onClick={() => setTab(t)}
                      style={{
                        padding: "10px 20px", background: "none", border: "none",
                        borderBottom: tab === t ? "2px solid var(--accent-green)" : "2px solid transparent",
                        color: tab === t ? "var(--accent-green)" : "var(--text-2)",
                        fontSize: "0.85rem", fontWeight: 600, cursor: "pointer", textTransform: "capitalize"
                      }}>
                      {t === "commits" ? `Commits (${commits.length})` : `Pull Requests (${pulls.length})`}
                    </button>
                  ))}
                  {tab === "pulls" && (
                    <select
                      value={prState}
                      onChange={(e) => { setPrState(e.target.value); }}
                      onBlur={reloadPrs}
                      style={{ marginLeft: "auto", marginRight: 12, background: "var(--bg-2)", color: "var(--text-1)", border: "1px solid var(--border)", borderRadius: 6, padding: "4px 8px", fontSize: "0.8rem" }}
                    >
                      <option value="open">Open</option>
                      <option value="closed">Closed</option>
                      <option value="all">All</option>
                    </select>
                  )}
                </div>

                {/* Tab content */}
                <div style={{ padding: 16 }}>
                  {detailLoading ? (
                    <Spinner />
                  ) : tab === "commits" ? (
                    commits.length === 0 ? (
                      <div className="empty-state"><span className="empty-icon">◫</span><p>No commits found</p></div>
                    ) : (
                      <div style={{ overflowX: "auto" }}>
                        <table className="data-table">
                          <thead><tr><th>SHA</th><th>Message</th><th>Author</th><th>When</th></tr></thead>
                          <tbody>{commits.map((c) => <CommitRow key={c.commit_id} commit={c} />)}</tbody>
                        </table>
                      </div>
                    )
                  ) : (
                    pulls.length === 0 ? (
                      <div className="empty-state"><span className="empty-icon">◎</span><p>No pull requests found</p></div>
                    ) : (
                      <div style={{ overflowX: "auto" }}>
                        <table className="data-table">
                          <thead><tr><th>#</th><th>Title</th><th>Status</th><th>Author</th><th>Opened</th></tr></thead>
                          <tbody>{pulls.map((p) => <PrRow key={p.id} pr={p} />)}</tbody>
                        </table>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {repos.length === 0 && !loading && !error && (
        <div className="card empty-state">
          <span className="empty-icon">◫</span>
          <p>Enter a GitHub username to explore their repositories</p>
        </div>
      )}
    </div>
  );
}
