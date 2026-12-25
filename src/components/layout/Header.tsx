import { useEffect, useRef, useState } from "react";
import { FileUp, Moon, MoreHorizontal, RotateCcw, ShieldCheck, Sun, Trash2 } from "lucide-react";
import { GithubIcon } from "../ui/BrandIcons";
import { useCV } from "../../store/cvStore";
import { useUI } from "../../store/ui";
import { useTheme } from "../../lib/theme";
import { ExportMenu } from "../export/ExportMenu";
import { Logo } from "./Logo";

export function Header() {
  const view = useCV((s) => s.view);
  const setView = useCV((s) => s.setView);
  const openDialog = useUI((s) => s.open);
  const { theme, toggle } = useTheme();
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setMenu(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const item = "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition hover:bg-slate-50 dark:hover:bg-slate-800";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl dark:border-slate-800/70 dark:bg-slate-950/80">
      <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
        <button onClick={() => setView("landing")} className="flex cursor-pointer items-center gap-2.5 rounded-lg" aria-label="Home">
          <Logo />
          <span className="text-[15px] font-semibold tracking-tight">
            CV <span className="text-indigo-600 dark:text-indigo-400">Creator</span>
          </span>
        </button>

        {view === "builder" && (
          <span className="ml-2 hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-100 md:inline-flex dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/20">
            <ShieldCheck className="h-3.5 w-3.5" /> Saved only on this device
          </span>
        )}

        <div className="ml-auto flex items-center gap-1.5">
          <button
            onClick={toggle}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>

          {view === "builder" && (
            <>
              <div ref={ref} className="relative">
                <button
                  onClick={() => setMenu((m) => !m)}
                  aria-label="More actions"
                  aria-haspopup="menu"
                  aria-expanded={menu}
                  className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                >
                  <MoreHorizontal className="h-5 w-5" />
                </button>
                {menu && (
                  <div role="menu" className="absolute right-0 z-50 mt-2 w-60 animate-pop rounded-2xl bg-white p-1.5 shadow-2xl shadow-slate-900/15 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                    <button role="menuitem" className={item} onClick={() => (setMenu(false), openDialog("pdf"))}>
                      <FileUp className="h-4 w-4 text-slate-500" /> Import from PDF or saved file
                    </button>
                    <button role="menuitem" className={item} onClick={() => (setMenu(false), openDialog("github"))}>
                      <GithubIcon className="h-4 w-4 text-slate-500" /> Import projects from GitHub
                    </button>
                    <div className="my-1 h-px bg-slate-100 dark:bg-slate-800" />
                    <button role="menuitem" className={item} onClick={() => (setMenu(false), setView("landing"))}>
                      <RotateCcw className="h-4 w-4 text-slate-500" /> Back to start
                    </button>
                    <button role="menuitem" className={`${item} text-rose-600 dark:text-rose-400`} onClick={() => (setMenu(false), openDialog("wipe"))}>
                      <Trash2 className="h-4 w-4" /> Wipe my data
                    </button>
                  </div>
                )}
              </div>
              <div className="hidden sm:block">
                <ExportMenu />
              </div>
              <div className="sm:hidden">
                <ExportMenu compact />
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
