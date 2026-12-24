// 画面の色。index.html の先頭でも同じ決まりで data-theme を付けている (開いたときのちらつきを防ぐ)。
import { getSettings } from "./settings";

const dark = window.matchMedia("(prefers-color-scheme: dark)");

export function applyTheme() {
  const { colorMode } = getSettings();
  const theme = colorMode === "system" ? (dark.matches ? "dark" : "light") : colorMode;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#1C1A22" : "#FBF8F2";
}
dark.addEventListener("change", applyTheme);
