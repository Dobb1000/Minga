export type ThemeMode = "system" | "light" | "dark";
const KEY = "minga.theme";

/** Läuft vor dem ersten Rendern (im <head>), damit nichts aufblitzt */
export const THEME_SCRIPT = `(function(){try{
var m=localStorage.getItem("${KEY}")||"system";
var d=m==="dark"||(m==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);
var r=document.documentElement;r.classList.toggle("dark",d);
document.querySelectorAll('meta[name="theme-color"]').forEach(function(t){t.setAttribute("content",d?"#0F1115":"#F3F5F8")});
}catch(e){}})();`;

export function getThemeMode(): ThemeMode {
  try {
    return (localStorage.getItem(KEY) as ThemeMode) || "system";
  } catch {
    return "system";
  }
}

export function applyTheme(mode: ThemeMode) {
  const dark = mode === "dark" || (mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", dark ? "#0F1115" : "#F3F5F8"));
}

export function setThemeMode(mode: ThemeMode) {
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    /* ignorieren */
  }
  applyTheme(mode);
}

/** Bei „System“ live mitwechseln, wenn das Handy umschaltet */
export function watchSystemTheme() {
  const mq = matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => {
    if (getThemeMode() === "system") applyTheme("system");
  };
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
