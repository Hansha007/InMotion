import { create } from "zustand";

const THEME_STORAGE_KEY = "inmotion-appearance-theme";
const themes = new Set(["dark", "system", "light"]);

function getSavedTheme() {
  const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
  return themes.has(savedTheme) ? savedTheme : "dark";
}

export function applyTheme(theme) {
  const useLightTheme =
    theme === "light" ||
    (theme === "system" &&
      window.matchMedia("(prefers-color-scheme: light)").matches);
  const resolvedTheme = useLightTheme ? "light" : "dark";

  document.documentElement.dataset.theme = resolvedTheme;
  document.documentElement.style.colorScheme =
    resolvedTheme === "light" ? "light" : "";
}

export const useThemeStore = create((set) => ({
  theme: getSavedTheme(),
  setTheme: (theme) => {
    if (!themes.has(theme)) {
      throw new Error(`Unsupported theme: ${theme}`);
    }

    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    applyTheme(theme);
    set({ theme });
  },
}));