import Groq from "groq-sdk";
import { pushMetric } from "../services/metricsClient.js";
import { notify } from "../services/notifyClient.js";
import dotenv from "dotenv";
dotenv.config();

// Lazy-init Groq client
let groqClient = null;
const getClient = () => {
  if (!groqClient && process.env.GROQ_API_KEY) {
    groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return groqClient;
};

const parseReview = (text) => {
  const issues = [], suggestions = [];
  let summary = "";
  for (const line of text.split("\n").map(l => l.trim()).filter(Boolean)) {
    const clean = line.replace(/^[-*•]\s*/, "");
    if (/^summary[:\s]/i.test(clean))
      summary = clean.replace(/^summary[:\s]*/i, "").trim();
    else if (/^(issue|warning|bug|vulnerability)[:\s]/i.test(clean))
      issues.push(clean.replace(/^[^:]+:\s*/, ""));
    else if (/^(suggestion|improvement|recommendation|fix)[:\s]/i.test(clean))
      suggestions.push(clean.replace(/^[^:]+:\s*/, ""));
  }
  if (!summary && text.length)
    summary = text.split("\n")[0].replace(/^[^:]+:\s*/, "").trim();
  return { summary, issues, suggestions };
};

const computeScore = (issueCount) => Math.max(20, 100 - issueCount * 8);

const mockReview = (context) => {
  const text = [
    `Summary: Reviewed code in ${context}. Functional but has common security patterns to address.`,
    `Issue: Potential SQL injection via string concatenation in database queries.`,
    `Issue: Missing input validation on user-supplied parameters.`,
    `Suggestion: Use parameterized queries or an ORM to prevent SQL injection.`,
    `Suggestion: Add try/catch blocks around all async operations.`,
    `Suggestion: Validate and sanitize all inputs before processing.`,
  ].join("\n");
  const parsed = parseReview(text);
  return { ...parsed, score: computeScore(parsed.issues.length), rawText: text, source: "mock" };
};

// ── POST /api/review — full commit review ─────────────────────
export const reviewCommit = async (req, res) => {
  const { repo, commit_id, developer, files } = req.body;
  if (!repo || !commit_id)
    return res.status(400).json({ error: "repo and commit_id are required" });
  if (!Array.isArray(files))
    return res.status(400).json({ error: "files must be an array" });

  const client = getClient();
  let result;

  if (!client) {
    result = mockReview(`${repo}@${commit_id}`);
  } else {
    const filesText = files
      .map(f => `File: ${f.path}\n${(f.diff || "").slice(0, 2000)}`)
      .join("\n\n");

    const prompt = `You are CodeGuardian, an expert code reviewer.
Review the following code changes for repo "${repo}", commit "${commit_id}".

Respond in this EXACT format (one item per line, no markdown):
Summary: [one sentence overview]
Issue: [specific bug or security problem]
Issue: [another issue if found]
Suggestion: [actionable fix]
Suggestion: [another suggestion]

Code to review:
${filesText || "No files provided — review general best practices."}`;

    try {
      const completion = await groqClient.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 1024,
      });
      const rawText = completion.choices[0]?.message?.content || "";
      const parsed = parseReview(rawText);
      result = { ...parsed, score: computeScore(parsed.issues.length), rawText, source: "groq" };
    } catch (err) {
      console.error("Groq error:", err.message);
      result = mockReview(`${repo}@${commit_id}`);
    }
  }

  const response = {
    success: true,
    repo,
    commit_id,
    developer: developer || "unknown",
    reviewedAt: new Date().toISOString(),
    ...result,
  };

  // Fire-and-forget: push to metrics and notifications
  pushMetric({
    commit_id, repo,
    developer: developer || "unknown",
    score: result.score,
    issues_count: result.issues?.length || 0,
    suggestions_count: result.suggestions?.length || 0,
    review_text: result.summary || "",
  });
  notify({
    subject: `[CodeGuardian] Review: ${repo} — Score ${result.score}/100`,
    message: result.summary || "Review complete",
    repo,
    commit_id,
  });

  return res.json(response);
};

// ── POST /api/review/snippet — quick paste review ─────────────
export const reviewCode = async (req, res) => {
  const { codeSnippet } = req.body;
  if (!codeSnippet)
    return res.status(400).json({ error: "codeSnippet is required" });

  const client = getClient();
  if (!client) {
    return res.json({
      review: "Mock review: Ensure proper error handling, input validation, parameterized queries, and consistent naming conventions.",
      reviewedAt: new Date().toISOString(),
    });
  }

  try {
    const completion = await groqClient.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "user",
          content: `Review this code for bugs, security issues, and improvements. Be concise and actionable:\n\n${codeSnippet}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 800,
    });
    const review = completion.choices[0]?.message?.content || "No review returned.";
    return res.json({ review, reviewedAt: new Date().toISOString() });
  } catch (err) {
    console.error("Groq snippet error:", err.message);
    return res.json({
      review: "Review failed — check GROQ_API_KEY in ai-review-service/.env",
      reviewedAt: new Date().toISOString(),
    });
  }
};

// ── GET /api/review/status ─────────────────────────────────────
export const getStatus = (_, res) => {
  const configured =
    !!process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.startsWith("gsk_");
  res.json({
    service: "ai-review-service",
    aiProvider: "groq",
    model: "llama-3.3-70b-versatile",
    configured,
    mode: configured ? "live" : "mock",
  });
};

