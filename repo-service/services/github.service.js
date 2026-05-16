
// services/githubService.js
import axios from "axios";

const BASE_URL = "https://api.github.com";

export const fetchRepoDetails = async (owner, repo) => {
  const res = await axios.get(`${BASE_URL}/repos/${owner}/${repo}`, {
    headers: { Authorization: `token ${process.env.GITHUB_TOKEN}` },
  });
  return res.data;
};

export const fetchCommits = async (owner, repo) => {
  const res = await axios.get(`${BASE_URL}/repos/${owner}/${repo}/commits`, {
    headers: { Authorization: `token ${process.env.GITHUB_TOKEN}` },
  });
  // Map commits to simplified format
  return res.data.map((commit) => ({
    commit_id: commit.sha,
    author: commit.commit.author.name,
    message: commit.commit.message,
    date: commit.commit.author.date,
    url: commit.html_url,
  }));
};

export const fetchPulls = async (owner, repo) => {
  const res = await axios.get(`${BASE_URL}/repos/${owner}/${repo}/pulls`, {
    headers: { Authorization: `token ${process.env.GITHUB_TOKEN}` },
  });
  return res.data.map((pr) => ({
    id: pr.id,
    title: pr.title,
    user: pr.user.login,
    state: pr.state,
    created_at: pr.created_at,
    url: pr.html_url,
  }));
};


