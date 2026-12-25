import type { Project } from "../types/cv";
import { newProject } from "./normalize";

export interface GhProfile {
  login: string;
  name: string | null;
  bio: string | null;
  blog: string | null;
  location: string | null;
  html_url: string;
}

export interface GhRepo {
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  fork: boolean;
  archived: boolean;
  pushed_at: string;
  homepage: string | null;
}

export type GitHubErrorKind = "not_found" | "rate_limited" | "network" | "unknown";

export class GitHubError extends Error {
  kind: GitHubErrorKind;
  constructor(kind: GitHubErrorKind, message: string) {
    super(message);
    this.kind = kind;
    this.name = "GitHubError";
  }
}

const USER_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

/** Accepts "user", "@user", "github.com/user", "https://github.com/user/repo". */
export function parseGitHubInput(input: string): string | null {
  let s = input.trim().replace(/^@/, "");
  const m = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#\s]+)/i.exec(s);
  if (m) s = m[1];
  else if (s.includes("/") || s.includes(".")) return null;
  return USER_RE.test(s) ? s : null;
}

type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

async function get<T>(url: string, f: FetchLike): Promise<T> {
  let res: Response;
  try {
    res = await f(url, { headers: { Accept: "application/vnd.github+json" } });
  } catch {
    throw new GitHubError("network", "Couldn't reach GitHub. Check your connection and try again.");
  }
  if (res.status === 404) throw new GitHubError("not_found", "No GitHub user with that name.");
  if ((res.status === 403 || res.status === 429) && res.headers.get("x-ratelimit-remaining") === "0") {
    throw new GitHubError("rate_limited", "GitHub's hourly limit for anonymous requests was reached. Try again in a little while.");
  }
  if (!res.ok) throw new GitHubError("unknown", `GitHub returned an error (${res.status}).`);
  return (await res.json()) as T;
}

/** Only these two public endpoints are called. Nothing from the CV is sent. */
export async function fetchGitHub(username: string, f: FetchLike = fetch): Promise<{ profile: GhProfile; repos: GhRepo[] }> {
  const u = encodeURIComponent(username);
  const profile = await get<GhProfile>(`https://api.github.com/users/${u}`, f);
  const repos = await get<GhRepo[]>(`https://api.github.com/users/${u}/repos?sort=updated&per_page=100`, f);
  return { profile, repos: Array.isArray(repos) ? repos : [] };
}

const titleCase = (s: string) => s.replace(/(^|[-\s])(\w)/g, (_, a, b) => a + b.toUpperCase());
const fmtStars = (n: number) => (n >= 1000 ? `${(Math.floor(n / 100) / 10).toFixed(1).replace(/\.0$/, "")}k+` : String(n));

export function rankRepos(repos: GhRepo[]): GhRepo[] {
  return repos
    .filter((r) => !r.fork && !r.archived)
    .sort((a, b) => b.stargazers_count - a.stargazers_count || Date.parse(b.pushed_at) - Date.parse(a.pushed_at));
}

export function repoToProject(r: GhRepo): Project {
  const tech = [r.language, ...(r.topics ?? []).slice(0, 4).map(titleCase)].filter(Boolean) as string[];
  return newProject({
    name: r.name,
    url: r.html_url.replace(/^https?:\/\/(www\.)?/, ""),
    tech: [...new Set(tech)].join(", "),
    description: r.description ?? "",
    bullets: r.stargazers_count >= 10 ? [`${fmtStars(r.stargazers_count)} stars on GitHub`] : [],
  });
}

export const reposToProjects = (repos: GhRepo[]): Project[] => rankRepos(repos).map(repoToProject);
