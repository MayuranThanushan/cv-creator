import { describe, it, expect } from "vitest";
import { fetchGitHub, GitHubError, parseGitHubInput, reposToProjects, type GhRepo } from "./github";

const repo = (o: Partial<GhRepo>): GhRepo => ({
  name: "r",
  html_url: "https://github.com/octo/r",
  description: null,
  language: null,
  topics: [],
  stargazers_count: 0,
  fork: false,
  archived: false,
  pushed_at: "2024-01-01T00:00:00Z",
  homepage: null,
  ...o,
});

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" }, ...init });

describe("parseGitHubInput", () => {
  it("accepts usernames, @handles and profile/repo URLs", () => {
    expect(parseGitHubInput("octo")).toBe("octo");
    expect(parseGitHubInput("  @octo-cat ")).toBe("octo-cat");
    expect(parseGitHubInput("https://github.com/octo/repo")).toBe("octo");
    expect(parseGitHubInput("github.com/octo")).toBe("octo");
    expect(parseGitHubInput("www.github.com/octo/")).toBe("octo");
  });
  it("rejects invalid input", () => {
    expect(parseGitHubInput("a b")).toBeNull();
    expect(parseGitHubInput("")).toBeNull();
    expect(parseGitHubInput("-bad")).toBeNull();
    expect(parseGitHubInput("https://gitlab.com/octo")).toBeNull();
  });
});

describe("fetchGitHub", () => {
  it("maps 404 to not_found", async () => {
    const f = async () => json({ message: "Not Found" }, { status: 404 });
    await expect(fetchGitHub("nobody", f)).rejects.toMatchObject({ kind: "not_found" });
  });
  it("maps 403 with exhausted rate limit to rate_limited", async () => {
    const f = async () => json({}, { status: 403, headers: { "x-ratelimit-remaining": "0" } });
    const err = await fetchGitHub("octo", f).catch((e) => e);
    expect(err).toBeInstanceOf(GitHubError);
    expect(err.kind).toBe("rate_limited");
  });
  it("maps fetch failures to network", async () => {
    const f = async () => {
      throw new TypeError("Failed to fetch");
    };
    await expect(fetchGitHub("octo", f)).rejects.toMatchObject({ kind: "network" });
  });
  it("only calls the public GitHub API for the given user", async () => {
    const urls: string[] = [];
    const f = async (u: string) => {
      urls.push(u);
      return u.includes("/repos") ? json([repo({ name: "a" })]) : json({ login: "octo", name: "Octo Cat", bio: null, blog: "", location: "Berlin", html_url: "https://github.com/octo" });
    };
    const r = await fetchGitHub("octo", f);
    expect(urls).toEqual(["https://api.github.com/users/octo", "https://api.github.com/users/octo/repos?sort=updated&per_page=100"]);
    expect(r.profile.name).toBe("Octo Cat");
    expect(r.repos).toHaveLength(1);
  });
});

describe("reposToProjects", () => {
  it("skips forks and archived repos and sorts by stars then recency", () => {
    const out = reposToProjects([
      repo({ name: "forked", fork: true, stargazers_count: 999 }),
      repo({ name: "old", archived: true, stargazers_count: 50 }),
      repo({ name: "recent", stargazers_count: 5, pushed_at: "2024-06-01T00:00:00Z" }),
      repo({ name: "older", stargazers_count: 5, pushed_at: "2023-01-01T00:00:00Z" }),
      repo({ name: "popular", stargazers_count: 40 }),
    ]);
    expect(out.map((p) => p.name)).toEqual(["popular", "recent", "older"]);
  });
  it("builds tech from language and topics and keeps description and url", () => {
    const [p] = reposToProjects([
      repo({ name: "my_cool-app", language: "TypeScript", topics: ["react", "vite"], description: "Does things", html_url: "https://github.com/octo/my_cool-app" }),
    ]);
    expect(p.name).toBe("my_cool-app");
    expect(p.tech).toBe("TypeScript, React, Vite");
    expect(p.description).toBe("Does things");
    expect(p.url).toBe("github.com/octo/my_cool-app");
    expect(p.id).toBeTruthy();
  });
  it("adds a stars highlight for notable repos", () => {
    const [p] = reposToProjects([repo({ stargazers_count: 1234 })]);
    expect(p.bullets).toEqual(["1.2k+ stars on GitHub"]);
  });
});
