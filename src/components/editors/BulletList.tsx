import { useRef } from "react";
import { Plus, X } from "lucide-react";

/**
 * Bullet point editor: Enter adds a bullet, Backspace on an empty bullet removes it,
 * pasting multiple lines splits them into bullets.
 */
export function BulletList({
  value,
  onChange,
  placeholder = "Achieved X by doing Y, resulting in Z",
  label = "Key achievements",
}: {
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  label?: string;
}) {
  const refs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const focus = (i: number, end = true) =>
    requestAnimationFrame(() => {
      const el = refs.current[i];
      if (!el) return;
      el.focus();
      const pos = end ? el.value.length : 0;
      el.setSelectionRange(pos, pos);
    });

  const items = value.length ? value : [""];
  const set = (i: number, v: string) => onChange(items.map((x, j) => (j === i ? v : x)));
  const insert = (i: number, vals: string[]) => onChange([...items.slice(0, i), ...vals, ...items.slice(i)]);
  const remove = (i: number) => onChange(items.filter((_, j) => j !== i));

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <span className="text-[13px] font-medium text-slate-700 dark:text-slate-300">{label}</span>
        <span className="text-[11px] text-slate-400">Enter for new bullet</span>
      </div>
      <ul className="space-y-1.5">
        {items.map((b, i) => (
          <li key={i} className="group/b flex items-start gap-2">
            <span className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" aria-hidden />
            <textarea
              ref={(el) => {
                refs.current[i] = el;
                if (el) {
                  el.style.height = "auto";
                  el.style.height = `${el.scrollHeight + 2}px`;
                }
              }}
              rows={1}
              value={b}
              aria-label={`${label} ${i + 1}`}
              placeholder={i === 0 ? placeholder : "Another achievement…"}
              className="block w-full resize-none rounded-lg border-0 bg-slate-50 px-3 py-1.5 text-sm leading-relaxed text-slate-900 ring-1 ring-inset ring-transparent transition placeholder:text-slate-400 hover:ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-slate-800/60 dark:text-slate-100 dark:hover:ring-slate-700 dark:focus:bg-slate-900"
              onChange={(e) => set(i, e.target.value.replace(/\n/g, " "))}
              onKeyDown={(e) => {
                const el = e.currentTarget;
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  const head = el.value.slice(0, el.selectionStart);
                  const tail = el.value.slice(el.selectionEnd);
                  onChange([...items.slice(0, i), head, tail, ...items.slice(i + 1)]);
                  focus(i + 1, false);
                } else if (e.key === "Backspace" && el.selectionStart === 0 && el.selectionEnd === 0 && i > 0) {
                  e.preventDefault();
                  const prevLen = items[i - 1].length;
                  onChange([...items.slice(0, i - 1), items[i - 1] + items[i], ...items.slice(i + 1)]);
                  requestAnimationFrame(() => {
                    const p = refs.current[i - 1];
                    p?.focus();
                    p?.setSelectionRange(prevLen, prevLen);
                  });
                } else if (e.key === "ArrowUp" && el.selectionStart === 0 && i > 0) {
                  e.preventDefault();
                  focus(i - 1);
                } else if (e.key === "ArrowDown" && el.selectionStart === el.value.length && i < items.length - 1) {
                  e.preventDefault();
                  focus(i + 1);
                }
              }}
              onPaste={(e) => {
                const text = e.clipboardData.getData("text");
                const lines = text
                  .split(/\r?\n/)
                  .map((l) => l.replace(/^\s*(?:[-•*▪●◦‣·]|\d+[.)])\s*/, "").trim())
                  .filter(Boolean);
                if (lines.length > 1) {
                  e.preventDefault();
                  const cur = items[i].trim();
                  const next = [...items];
                  next.splice(i, 1, ...(cur ? [cur, ...lines] : lines));
                  onChange(next);
                  focus(i + lines.length - (cur ? 0 : 1));
                }
              }}
            />
            <button
              aria-label={`Remove bullet ${i + 1}`}
              onClick={() => (items.length > 1 ? remove(i) : set(0, ""))}
              className="mt-1 cursor-pointer rounded-md p-1 text-slate-300 opacity-100 transition hover:bg-slate-100 hover:text-rose-500 sm:opacity-0 sm:group-focus-within/b:opacity-100 sm:group-hover/b:opacity-100 dark:text-slate-600 dark:hover:bg-slate-800"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
      <button
        onClick={() => {
          insert(items.length, [""]);
          focus(items.length);
        }}
        className="ml-3.5 inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/10"
      >
        <Plus className="h-3.5 w-3.5" /> Add bullet
      </button>
    </div>
  );
}
