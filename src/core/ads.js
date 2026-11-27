/**
 * POND FEAST · 广告桥接模块
 * ------------------------------------------------------------------
 * 优先走公共 SDK（window.GameSDK.ads）；SDK 缺席时用 mock 模拟插播，
 * 保证业务代码无需感知差异。广告位定义见 config/ads.config.js。
 */

import { ADS_CONFIG } from "../../config/ads.config.js";

const SDK = () => (typeof window !== "undefined" ? window.GameSDK : null);

/** 是否有可用的 SDK 广告实现 */
export function adsAvailable() {
  const sdk = SDK();
  return !!(sdk && sdk.ads && typeof sdk.ads.showRewarded === "function");
}

/**
 * 展示插屏广告（回合结束时调用）。
 * @returns {Promise<{shown:boolean, reason?:string}>}
 */
export async function showInterstitial(placement = "roundOver") {
  const sdk = SDK();
  if (adsAvailable()) {
    try { return await sdk.ads.showInterstitial(placement); }
    catch (e) { return { shown: false, reason: String(e && e.message || e) }; }
  }
  if (!ADS_CONFIG.enabled || !ADS_CONFIG.placements[placement]?.enabled) {
    return { shown: false, reason: "disabled" };
  }
  return mockShow(ADS_CONFIG.global.simulateMs);
}

/**
 * 展示激励视频（如结算页成绩翻倍）。
 * @returns {Promise<{completed:boolean, shown:boolean}>}
 */
export async function showRewarded(placement = "doubleScore") {
  const sdk = SDK();
  if (adsAvailable()) {
    try { return await sdk.ads.showRewarded(placement); }
    catch (e) { return { completed: false, shown: false, reason: String(e && e.message || e) }; }
  }
  const p = ADS_CONFIG.placements[placement];
  if (!ADS_CONFIG.enabled || !p?.enabled) return { completed: false, shown: false, reason: "disabled" };
  const r = await mockShow(ADS_CONFIG.global.simulateMs);
  return { completed: r.shown, shown: r.shown };
}

/** mock 播放：展示遮罩 1.2 秒后自动关闭 */
function mockShow(ms) {
  return new Promise((resolve) => {
    const overlay = document.getElementById("overlay-ad");
    const text = document.getElementById("ad-text");
    if (!overlay) { setTimeout(() => resolve({ shown: true }), ms); return; }
    overlay.classList.remove("hidden");
    overlay.classList.add("show");
    if (text) text.textContent = ADS_CONFIG.mockText || "Advertisement";
    setTimeout(() => {
      overlay.classList.remove("show");
      setTimeout(() => overlay.classList.add("hidden"), 350);
      resolve({ shown: true });
    }, ms);
  });
}
