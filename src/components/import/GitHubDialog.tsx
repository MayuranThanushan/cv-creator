import { useMemo, useState } from "react";
import { AlertTriangle, Check, Search, Star } from "lucide-react";
import { useCV } from "../../store/cvStore";
import { useUI } from "../../store/ui";
import { toast } from "../../store/toast";
import { fetchGitHub, GitHubError, parseGitHubInput, rankRepos, repoToProject, type GhProfile, type GhRepo } from "../../lib/github";
import { newLink } from "../../lib/normalize";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { GithubIcon } from "../ui/BrandIcons";

const PRESELECT = 6;

export function GitHubDialog() {
  const close = useUI((s) => s.close);
  const set = useCV((s) => s.set);
  const setView = useCV((s) => s.setView);
  const setActive = useCV((s) => s.setActiveSection);
  const existing = useCV((s) => s.data.projects);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ profile: GhProfile; repos: GhRepo[] } | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [fillProfile, setFillProfile] = useState(true);

  const already = useMemo(() => new Set(existing.map((p) => p.url.toLowerCase())), [existing]);

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const user = parseGitHubInput(input);
    if (!user) {
      setError("Enter a GitHub username or profile link, like octocat or github.com/octocat.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const r = await fetchGitHub(user);
      const ranked = rankRepos(r.repos);
      setResult({ profile: r.profile, repos: ranked });
      setPicked(new Set(ranked.slice(0, PRESELECT).map((x) => x.name)));
      if (!ranked.length) setError("This account has no public repositories of its own (forks and archived repos are skipped).");
    } catch (err) {
      setError(err instanceof GitHubError ? err.message : "Something went wrong talking to GitHub.");
    } finally {
      setLoading(false);
    }
  };

  const toggle = (name: string) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(name)) n.delete(name);
      else n.add(name);
      return n;
    });

  const apply = () => {
    if (!result) return;
    const chosen = result.repos.filter((r) => picked.has(r.name)).map(repoToProject).filter((p) => !already.has(p.url.toLowerCase()));
    const { profile } = result;
    set((d) => {
      d.projects.push(...chosen);
      if (!fillProfile) return;
      if (!d.personal.name.trim() && profile.name) d.personal.name = profile.name;
      if (!d.personal.location.trim() && profile.location) d.personal.location = profile.location;
      const has = (re: RegExp) => d.personal.links.some((l) => re.test(l.url));
      if (!has(/github\.com/i)) d.personal.links.push(newLink({ label: "GitHub", url: `github.com/${profile.login}` }));
      const blog = (profile.blog ?? "").trim().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
      if (blog && !d.personal.links.some((l) => l.url.toLowerCase().includes(blog.toLowerCase()))) {
        d.personal.links.push(newLink({ label: "Website", url: blog }));
      }
    });
    setActive("projects");
    setView("builder");
    close();
    toast({
      tone: "success",
      title: chosen.length ? `Added ${chosen.length} project${chosen.length === 1 ? "" : "s"}` : "Profile details added",
      description: chosen.length ? "Polish each description and add a highlight or two." : undefined,
    });
  };

  return (
    <Modal
      open
      onClose={close}
      size="lg"
      icon={<GithubIcon className="h-5 w-5" />}
      title="Import from GitHub"
      description="Turn your best public repositories into CV projects. Only your username is sent, to GitHub's public API."
      footer={
        <>
          <Button onClick={close}>Cancel</Button>
          {result && (
            <Button variant="primary" onClick={apply} disabled={!picked.size && !fillProfile}>
              {picked.size ? `Add ${picked.size} project${picked.size === 1 ? "" : "s"}` : "Add profile details"}
            </Button>
          )}
        </>
      }
    >
      <form onSubmit={search} className="flex gap-2">
        <div className="flex flex-1 items-center rounded-xl bg-white ring-1 ring-inset ring-slate-200 focus-within:ring-2 focus-within:ring-indigo-500 dark:bg-slate-900 dark:ring-slate-700">
          <span className="select-none pl-3.5 text-sm text-slate-400">github.com/</span>
          <input
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="GitHub username"
            placeholder="username"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className="min-w-0 flex-1 border-0 bg-transparent py-2.5 pr-3 text-sm outline-none focus:outline-none"
          />
        </div>
        <Button type="submit" variant="primary" loading={loading} icon={<Search className="h-4 w-4" />}>
          Find
        </Button>
      </form>

      {error && (
        <div role="alert" className="mt-4 flex gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-500/20">
          <AlertTriangle className="h-5 w-5 shrink-0" /> {error}
        </div>
      )}

      {loading && (
        <div className="mt-6 space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
          ))}
        </div>
      )}

      {result && result.repos.length > 0 && (
        <div className="mt-6">
          <div className="mb-3 flex items-baseline justify-between">
            <p className="text-sm font-semibold">
              {result.profile.name || result.profile.login} · {result.repos.length} repositories
            </p>
            <div className="flex gap-3 text-xs font-medium">
              <button className="cursor-pointer text-indigo-600 hover:underline dark:text-indigo-400" onClick={() => setPicked(new Set(result.repos.map((r) => r.name)))}>
                All
              </button>
              <button className="cursor-pointer text-slate-500 hover:underline" onClick={() => setPicked(new Set())}>
                None
              </button>
            </div>
          </div>
          <ul className="scrollbar-thin max-h-80 space-y-2 overflow-y-auto pr-1">
            {result.repos.map((r) => {
              const on = picked.has(r.name);
              const dup = already.has(r.html_url.replace(/^https?:\/\/(www\.)?/, "").toLowerCase());
              return (
                <li key={r.name}>
                  <button
                    onClick={() => toggle(r.name)}
                    aria-pressed={on}
                    disabled={dup}
                    className={`flex w-full cursor-pointer items-start gap-3 rounded-2xl p-3 text-left ring-1 transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      on ? "bg-indigo-50/70 ring-indigo-300 dark:bg-indigo-500/10 dark:ring-indigo-500/40" : "ring-slate-200 hover:ring-slate-300 dark:ring-slate-800 dark:hover:ring-slate-700"
                    }`}
                  >
                    <span
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md ring-1 transition ${
                        on ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white ring-slate-300 dark:bg-slate-900 dark:ring-slate-600"
                      }`}
                    >
                      {on && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold">{r.name}</span>
                        {dup && <span className="text-[11px] text-slate-500">already added</span>}
                      </span>
                      {r.description && <span className="mt-0.5 line-clamp-2 block text-xs text-slate-600 dark:text-slate-400">{r.description}</span>}
                      <span className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-500">
                        {r.language && <span>{r.language}</span>}
                        <span className="inline-flex items-center gap-0.5">
                          <Star className="h-3 w-3" /> {r.stargazers_count}
                        </span>
                        <span>Updated {new Date(r.pushed_at).toLocaleDateString(undefined, { month: "short", year: "numeric" })}</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
            <input type="checkbox" className="mt-0.5 h-4 w-4 cursor-pointer accent-indigo-600" checked={fillProfile} onChange={(e) => setFillProfile(e.target.checked)} />
            <span>
              Also add my GitHub link{result.profile.blog ? " and website" : ""}, and fill name/location if they're empty
            </span>
          </label>
        </div>
      )}
      {loading === false && !result && !error && (
        <p className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          Forks and archived repositories are skipped. Your most-starred work is pre-selected.
        </p>
      )}
    </Modal>
  );
}
