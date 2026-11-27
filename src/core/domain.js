/**
 * POND FEAST · 域名锁模块（SDK 兜底实现）
 * ------------------------------------------------------------------
 * 游戏仅授权 localhost / 127.0.0.1 / pipygames.com（含 www）。
 * 其他域名：加载完成后展示倒计时面板，3 秒后自动跳转 pipygames.com。
 * 公共 SDK 在场时优先使用 SDK.protect.guardDomain，本模块作为兜底。
 */

import { DOMAIN_CONFIG } from "../../config/domains.config.js";
import { t } from "./i18n.js";

function hostAllowed(host, allowed) {
  const h = String(host || "").toLowerCase().split(":")[0];
  return allowed.some((a) => h === a || h.endsWith("." + a));
}

function isLocalFile() {
  return location.protocol === "file:";
}

function inIframe() {
  try { return window.self !== window.top; } catch (_) { return true; }
}

/**
 * 执行域名校验。
 * @returns {boolean} true = 已放行；false = 已进入锁定流程
 */
export function guardDomain() {
  const cfg = DOMAIN_CONFIG;
  if (!cfg.enabled) return true;

  // 本地 file:// 调试放行（上线前将 allowFileProtocol 改为 false）
  if (isLocalFile() && cfg.allowFileProtocol) return true;

  const host = location.hostname;
  if (hostAllowed(host, cfg.allowedHosts)) return true;

  // iframe 内嵌且宿主域名未授权时，同样进入锁定流程
  if (inIframe() && !cfg.allowIframe) {
    // allowIframe=false 意味着禁止嵌套 → 锁定
  } else if (inIframe()) {
    // 嵌套场景按宿主域判断（location.hostname 即宿主）
  }

  showDomainLock(cfg);
  return false;
}

/** 展示倒计时锁定面板并执行跳转 */
function showDomainLock(cfg) {
  const overlay = document.getElementById("overlay-domain");
  if (!overlay) return redirectNow(cfg);
  overlay.classList.remove("hidden");
  overlay.classList.add("show");

  const body = document.getElementById("domain-body");
  const hostEl = document.getElementById("domain-host");
  const goBtn = document.getElementById("domain-go");
  if (hostEl) hostEl.textContent = "HOST: " + location.host;

  let sec = Math.ceil(cfg.redirectDelayMs / 1000);
  const tick = () => {
    if (body) body.textContent = t("domain_body", { sec });
    if (sec <= 0) { redirectNow(cfg); return; }
    sec -= 1;
    setTimeout(tick, 1000);
  };
  tick();

  if (goBtn) goBtn.addEventListener("click", () => redirectNow(cfg));
}

function redirectNow(cfg) {
  try { location.replace(cfg.redirectUrl); } catch (_) { /* noop */ }
}
