import { useEffect, useState } from "react";

const KEY = "cv-creator:theme";
type Theme = "light" | "dark";

const initial = (): Theme => {
  const saved = localStorage.getItem(KEY);
  if (saved === "light" || saved === "dark") return saved;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initial);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
  }, [theme]);
  return {
    theme,
    toggle: () =>
      setTheme((t) => {
        const n = t === "dark" ? "light" : "dark";
        localStorage.setItem(KEY, n);
        return n;
      }),
  };
}
