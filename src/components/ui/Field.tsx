import { forwardRef, useId, useLayoutEffect, useRef, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";

export const inputCls =
  "block w-full rounded-xl border-0 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs ring-1 ring-inset ring-slate-200 transition placeholder:text-slate-400 hover:ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-50 disabled:text-slate-400 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700 dark:placeholder:text-slate-500 dark:hover:ring-slate-600 dark:focus:ring-indigo-400 dark:disabled:bg-slate-800/50";

export function Field({
  label,
  hint,
  error,
  children,
  className = "",
  htmlFor,
  trailing,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  className?: string;
  htmlFor?: string;
  trailing?: ReactNode;
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="text-[13px] font-medium text-slate-700 dark:text-slate-300">
          {label}
        </label>
        {trailing}
      </div>
      {children}
      {error ? (
        <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: ReactNode; error?: string; wrapClass?: string };

export const TextInput = forwardRef<HTMLInputElement, InputProps>(function TextInput(
  { label, hint, error, wrapClass, className = "", id, ...rest },
  ref
) {
  const auto = useId();
  const inputId = id ?? auto;
  const input = (
    <input
      ref={ref}
      id={inputId}
      aria-invalid={error ? true : undefined}
      className={`${inputCls} ${error ? "ring-rose-400 focus:ring-rose-500" : ""} ${className}`}
      {...rest}
    />
  );
  if (!label) return input;
  return (
    <Field label={label} hint={hint} error={error} htmlFor={inputId} className={wrapClass}>
      {input}
    </Field>
  );
});

type AreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { minRows?: number };

/** Textarea that grows with its content. */
export const AutoTextarea = forwardRef<HTMLTextAreaElement, AreaProps>(function AutoTextarea(
  { className = "", minRows = 3, value, ...rest },
  outer
) {
  const inner = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return (
    <textarea
      ref={(el) => {
        inner.current = el;
        if (typeof outer === "function") outer(el);
        else if (outer) outer.current = el;
      }}
      rows={minRows}
      value={value}
      className={`${inputCls} resize-none leading-relaxed ${className}`}
      {...rest}
    />
  );
});

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: THIS_YEAR + 6 - 1960 }, (_, i) => THIS_YEAR + 5 - i);

/** Month + year picker that works the same in every browser. Value: "YYYY-MM", "YYYY" or "". */
export function MonthYear({
  value,
  onChange,
  disabled,
  label,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  label: string;
  id?: string;
}) {
  const m = /^(\d{4})(?:-(\d{2}))?$/.exec(value);
  const year = m?.[1] ?? "";
  const month = m?.[2] ?? "";
  const emit = (y: string, mo: string) => onChange(y ? (mo ? `${y}-${mo}` : y) : "");
  const sel = `${inputCls} appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%2394a3b8' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3E%3C/svg%3E")] bg-[length:1.1rem] bg-[right_0.5rem_center] bg-no-repeat pr-8`;
  return (
    <div className="grid grid-cols-[1fr_1.1fr] gap-2" role="group" aria-label={label}>
      <select
        id={id}
        aria-label={`${label} month`}
        className={sel}
        value={month}
        disabled={disabled}
        onChange={(e) => emit(year || String(THIS_YEAR), e.target.value)}
      >
        <option value="">Month</option>
        {MONTHS.map((mo, i) => (
          <option key={mo} value={String(i + 1).padStart(2, "0")}>
            {mo}
          </option>
        ))}
      </select>
      <select
        aria-label={`${label} year`}
        className={sel}
        value={year}
        disabled={disabled}
        onChange={(e) => emit(e.target.value, e.target.value ? month : "")}
      >
        <option value="">Year</option>
        {YEARS.map((y) => (
          <option key={y} value={String(y)}>
            {y}
          </option>
        ))}
      </select>
    </div>
  );
}
