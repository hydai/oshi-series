import { readonly, ref, type Ref } from "vue";

export type Theme = "classic" | "light" | "dark";

// The key, the query and the colors are repeated in the inline script of
// index.html, which picks the theme before the first paint. Keep them in step.
const STORAGE_KEY = "theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";
const THEME_COLOR: Record<Theme, string> = { classic: "#ffffff", light: "#F8F9FA", dark: "#121418" };

/** The visitor's saved theme; null when nothing valid is saved or storage is blocked. */
export function savedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "classic" || value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

/** What the system prefers; light where there is no matchMedia (jsdom). */
export function systemTheme(): "light" | "dark" {
  return typeof window.matchMedia === "function" && window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

const theme = ref<Theme>(savedTheme() ?? systemTheme());

// Whether the visitor has picked a theme in this visit. With storage blocked nothing is saved,
// so savedTheme() alone cannot tell a pick from no pick. startTheme() begins a visit afresh.
let picked = false;

/** The theme on screen. Change it with applyTheme or toggleTheme. */
export const currentTheme: Readonly<Ref<Theme>> = readonly(theme);

/** Shows `next`, without saving it. */
export function applyTheme(next: Theme): void {
  theme.value = next;
  document.documentElement.dataset.theme = next;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[next]);
}

/** Shows `next` and remembers it; from then on this visit no longer follows the system. */
export function chooseTheme(next: Theme): void {
  applyTheme(next);
  picked = true;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage is blocked (some private modes): the pick is not saved but lasts for this visit.
  }
}

/** Switches to the other theme and remembers the choice. */
export function toggleTheme(): void {
  chooseTheme(theme.value === "dark" ? "light" : "dark");
}

/**
 * Shows the saved theme, else the system's, and follows the system until the
 * visitor picks one. Returns a function that stops following.
 */
export function startTheme(): () => void {
  picked = false;
  applyTheme(savedTheme() ?? systemTheme());
  if (typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(DARK_QUERY);
  const follow = () => {
    if (!picked && savedTheme() === null) applyTheme(systemTheme());
  };
  query.addEventListener("change", follow);
  return () => query.removeEventListener("change", follow);
}
