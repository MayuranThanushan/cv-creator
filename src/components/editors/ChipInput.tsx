import { useState } from "react";
import { X } from "lucide-react";

/** Tag input: Enter or comma adds, Backspace on empty removes last, paste splits on , ; | newline. */
export function ChipInput({
  value,
  onChange,
  placeholder = "Type a skill and press Enter",
  ariaLabel,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  ariaLabel: string;
}) {
  const [draft, setDraft] = useState("");
  const add = (raw: string) => {
    const parts = raw
      .split(/[,;|\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return;
    const lower = new Set(value.map((v) => v.toLowerCase()));
    const next = [...value];
    for (const p of parts) {
      if (!lower.has(p.toLowerCase())) {
        next.push(p);
        lower.add(p.toLowerCase());
      }
    }
    onChange(next);
    setDraft("");
  };

  return (
    <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl bg-white p-1.5 ring-1 ring-inset ring-slate-200 transition focus-within:ring-2 focus-within:ring-indigo-500 hover:ring-slate-300 dark:bg-slate-900 dark:ring-slate-700">
      {value.map((v, i) => (
        <span
          key={v + i}
          className="inline-flex animate-pop items-center gap-1 rounded-lg bg-indigo-50 py-1 pl-2.5 pr-1 text-[13px] font-medium text-indigo-700 ring-1 ring-inset ring-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-500/20"
        >
          {v}
          <button
            aria-label={`Remove ${v}`}
            onClick={() => onChange(value.filter((_, j) => j !== i))}
            className="cursor-pointer rounded p-0.5 text-indigo-400 hover:bg-indigo-100 hover:text-indigo-700 dark:hover:bg-indigo-500/20"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <input
        value={draft}
        aria-label={ariaLabel}
        placeholder={value.length ? "Add more…" : placeholder}
        className="min-w-[8rem] flex-1 border-0 bg-transparent px-2 py-1 text-sm outline-none placeholder:text-slate-400 focus:outline-none dark:placeholder:text-slate-500"
        onChange={(e) => {
          const v = e.target.value;
          if (/[,;|]/.test(v)) add(v);
          else setDraft(v);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
            e.preventDefault();
            add(draft);
          } else if (e.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onPaste={(e) => {
          const t = e.clipboardData.getData("text");
          if (/[,;|\n]/.test(t)) {
            e.preventDefault();
            add(draft + t);
          }
        }}
        onBlur={() => add(draft)}
      />
    </div>
  );
}
