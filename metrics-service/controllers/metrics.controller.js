import { run, all, get, saveDb } from "../db/db.js";

export const getMetrics = (_, res) => {
  try {
    const summary = get(`
      SELECT
        (SELECT COUNT(*) FROM commits) AS total_commits,
        (SELECT COUNT(*) FROM pull_requests) AS total_prs,
        (SELECT COUNT(*) FROM ai_reviews) AS total_reviews,
        (SELECT ROUND(AVG(score), 1) FROM ai_reviews WHERE score > 0) AS avg_score
    `);

    const developerStats = all(`
      SELECT
        c.developer,
        COUNT(DISTINCT c.commit_id) AS total_commits,
        ROUND(AVG(ar.score), 1) AS avg_score,
        COALESCE(SUM(ar.issues_count), 0) AS total_issues
      FROM commits c
      LEFT JOIN ai_reviews ar ON c.commit_id = ar.commit_id
      GROUP BY c.developer
      ORDER BY total_commits DESC
      LIMIT 20
    `);

    const repoStats = all(`
      SELECT
        c.repo,
        COUNT(DISTINCT c.commit_id) AS total_commits,
        COUNT(DISTINCT c.developer) AS contributors,
        ROUND(AVG(ar.score), 1) AS avg_review_score
      FROM commits c
      LEFT JOIN ai_reviews ar ON c.commit_id = ar.commit_id
      GROUP BY c.repo
      ORDER BY total_commits DESC
      LIMIT 10
    `);

    const recentReviews = all(`
      SELECT ar.*, c.developer, c.message
      FROM ai_reviews ar
      LEFT JOIN commits c ON ar.commit_id = c.commit_id
      ORDER BY ar.reviewed_at DESC
      LIMIT 15
    `);

    res.json({ summary, developerStats, repoStats, recentReviews });
  } catch (err) {
    console.error("Metrics error:", err.message);
    res.status(500).json({ error: "Metrics fetch failed" });
  }
};

export const saveMetric = (req, res) => {
  const { commit_id, repo, developer, score, issues_count, suggestions_count, review_text } = req.body;
  if (!commit_id || !repo) return res.status(400).json({ error: "commit_id and repo required" });
  try {
    run(`INSERT OR IGNORE INTO commits (commit_id, developer, repo) VALUES (?, ?, ?)`,
      [commit_id, developer || "unknown", repo]);
    run(`INSERT INTO ai_reviews (commit_id, repo, developer, score, issues_count, suggestions_count, review_text)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [commit_id, repo, developer || "unknown", score || 0, issues_count || 0, suggestions_count || 0, review_text || ""]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getCommits = (_, res) => {
  try { res.json(all(`SELECT * FROM commits ORDER BY created_at DESC LIMIT 50`)); }
  catch (err) { res.status(500).json({ error: err.message }); }
};

export const getReviews = (_, res) => {
  try {
    res.json(all(`
      SELECT ar.*, c.developer, c.message
      FROM ai_reviews ar
      LEFT JOIN commits c ON ar.commit_id = c.commit_id
      ORDER BY ar.reviewed_at DESC LIMIT 50
    `));
  } catch (err) { res.status(500).json({ error: err.message }); }
};
