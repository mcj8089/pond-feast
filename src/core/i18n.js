/**
 * POND FEAST · i18n 多语言模块
 * ------------------------------------------------------------------
 * 文案源：config/locales.js（英文为默认语言）。
 * 语言优先级：URL ?lang= → 存档 → 默认 en；游戏内不提供切换按钮。
 */

import { LOCALES } from "../../config/locales.js";

const DEFAULT_LANG = "en";
let currentLang = DEFAULT_LANG;

/** 归一化语言码：zh* → zh，en* → en，其余回退默认 */
export function normalizeLang(raw) {
  const s = String(raw || "").toLowerCase();
  if (s.startsWith("zh")) return "zh";
  if (s.startsWith("en")) return "en";
  return DEFAULT_LANG;
}

/** 初始化语言（在 splash 最早阶段调用一次） */
export function initI18n(savedLang) {
  let from = "default";
  try {
    const q = new URLSearchParams(location.search).get("lang");
    if (q) { currentLang = normalizeLang(q); from = "url"; }
    else if (savedLang) { currentLang = normalizeLang(savedLang); from = "save"; }
  } catch (_) { /* 隐私模式下 URLSearchParams 仍可用，这里兜底 */ }
  document.documentElement.lang = currentLang === "zh" ? "zh-CN" : "en";
  return { lang: currentLang, from };
}

/** 当前语言码 */
export function lang() {
  return currentLang;
}

/**
 * 取文案：t("menu_play")；支持 {name}/{score} 插值。
 * 找不到键时回退英文，再回退键名本身。
 */
export function t(key, vars) {
  const pack = LOCALES[currentLang] || LOCALES[DEFAULT_LANG];
  let str = pack[key];
  if (str == null) str = LOCALES[DEFAULT_LANG][key];
  if (str == null) return key;
  if (vars) {
    for (const k of Object.keys(vars)) {
      str = str.split("{" + k + "}").join(String(vars[k]));
    }
  }
  return str;
}

/** 把 data-i18n / data-i18n-ph / data-i18n-title 应用到 DOM（含 data-i18n-attr 扩展） */
export function applyI18n(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.getAttribute("data-i18n"));
  });
  root.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    el.setAttribute("placeholder", t(el.getAttribute("data-i18n-ph")));
  });
  root.querySelectorAll("[data-i18n-title]").forEach((el) => {
    el.setAttribute("title", t(el.getAttribute("data-i18n-title")));
    el.setAttribute("aria-label", t(el.getAttribute("data-i18n-title")));
  });
}
