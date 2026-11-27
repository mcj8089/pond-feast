/**
 * POND FEAST · 社媒分享模块
 * ------------------------------------------------------------------
 * ① 移动端：优先 navigator.share 一键调起系统分享面板；
 * ② 桌面端：Facebook / X / Reddit / WhatsApp / Telegram / LinkedIn
 *    打开官方分享 URL（新标签页）；
 * ③ TikTok / Instagram / YouTube：生成带昵称与站点信息的分享卡片，
 *    引导「保存图片 → 打开 App 发布」；
 * ④ 分享卡片：Canvas 截取游戏画面 + 妆点昵称 / 徽章 / 站址，导出 PNG；
 * ⑤ 每次分享触发 SDK 埋点（平台 + 结果）。
 */

import { GAME_CONFIG } from "../../config/game.config.js";
import { t } from "../core/i18n.js";

const SITE = GAME_CONFIG.meta.site;
const GAME_URL = "https://" + SITE + "/games/pond-feast/";

/** 平台定义：官方分享 URL / 图标 / 卡片型平台标记 */
const PLATFORMS = [
  { id: "facebook", name: "Facebook", url: (u, txt) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}` },
  { id: "x", name: "X", url: (u, txt) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(txt)}` },
  { id: "reddit", name: "Reddit", url: (u, txt) => `https://www.reddit.com/submit?url=${encodeURIComponent(u)}&title=${encodeURIComponent(txt)}` },
  { id: "whatsapp", name: "WhatsApp", url: (u, txt) => `https://api.whatsapp.com/send?text=${encodeURIComponent(txt + " " + u)}` },
  { id: "telegram", name: "Telegram", url: (u, txt) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(txt)}` },
  { id: "linkedin", name: "LinkedIn", url: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}` },
  { id: "tiktok", name: "TikTok", card: true },
  { id: "instagram", name: "Instagram", card: true },
  { id: "youtube", name: "YouTube", card: true },
];

/* 各平台官方品牌 SVG path（24×24 viewBox 简化图标） */
const ICONS = {
  facebook: '<path fill="#1877F2" d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 22 12z"/>',
  x: '<path fill="#111" d="M17.8 3h3.1l-6.8 7.8L22 21h-6.3l-4.9-6.4L5.2 21H2.1l7.3-8.3L2 3h6.4l4.4 5.9L17.8 3zm-1.1 16.1h1.7L7.5 4.7H5.7l11 14.4z"/>',
  reddit: '<path fill="#FF4500" d="M22 12.1c0-1.2-1-2.2-2.2-2.2-.6 0-1.1.2-1.5.6-1.5-1-3.5-1.7-5.7-1.8l1-4.6 3.2.7a1.6 1.6 0 1 0 .2-1l-3.6-.8c-.3-.1-.5.1-.6.4l-1.1 5.3c-2.3.1-4.3.7-5.8 1.8-.4-.4-.9-.6-1.5-.6A2.2 2.2 0 0 0 3 13.4c0 .1 0 .2.1.3-.1.3-.1.6-.1 1 0 3.4 4 6.2 9 6.2s9-2.8 9-6.2v-1c0-.3 0-.6-.1-.9.7-.4 1.1-1.1 1.1-1.9zM8.1 13.6a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0zm7.6 4.2c-1 1-2.6 1.1-3.7 1.1s-2.7-.1-3.7-1.1a.4.4 0 0 1 .6-.6c.7.7 1.9.9 3.1.9s2.4-.2 3.1-.9a.4.4 0 0 1 .6.6zm-.3-2.7a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/>',
  whatsapp: '<path fill="#25D366" d="M12 2a10 10 0 0 0-8.5 15.3L2 22l4.9-1.4A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-2.9.8.8-2.8-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.4 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s1 2.6 1.1 2.8a10 10 0 0 0 3.8 3.3c1.8.8 2.2.6 2.6.6s1.3-.5 1.5-1.1.2-1 .1-1.1l-.4-.4z"/>',
  telegram: '<path fill="#26A5E4" d="M21.9 4.6 19 19.3c-.2 1-.8 1.2-1.6.8l-4.5-3.3-2.2 2.1c-.2.2-.4.4-.9.4l.3-4.6L18.6 7c.4-.3-.1-.5-.6-.2L7.1 13.4l-4.4-1.4c-1-.3-1-1 .2-1.4L20.5 3.3c.8-.3 1.6.2 1.4 1.3z"/>',
  linkedin: '<path fill="#0A66C2" d="M20.4 3H3.6A.6.6 0 0 0 3 3.6v16.8c0 .3.3.6.6.6h16.8c.3 0 .6-.3.6-.6V3.6a.6.6 0 0 0-.6-.6zM8.3 18.4H5.7V9.7h2.6v8.7zM7 8.5a1.6 1.6 0 1 1 0-3.1 1.6 1.6 0 0 1 0 3.1zm11.4 9.9h-2.6v-4.2c0-1 0-2.3-1.4-2.3s-1.6 1.1-1.6 2.2v4.3h-2.6V9.7h2.5v1.2a2.8 2.8 0 0 1 2.5-1.4c2.7 0 3.2 1.8 3.2 4.1v4.8z"/>',
  tiktok: '<path fill="#111" d="M16.6 3c.4 2.2 1.8 3.6 4 3.9v2.9c-1.5 0-2.9-.5-4-1.3v6.2a5.9 5.9 0 1 1-5.9-5.9c.3 0 .7 0 1 .1v3a2.9 2.9 0 1 0 2 2.8V3h2.9z"/>',
  instagram: '<g fill="none" stroke="#E1306C" stroke-width="1.8"><rect x="3.4" y="3.4" width="17.2" height="17.2" rx="4.6"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" fill="#E1306C" stroke="none"/></g>',
  youtube: '<path fill="#FF0000" d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.3 5 12 5 12 5s-6.3 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.7 19 12 19 12 19s6.3 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15.2V8.8L15.5 12 10 15.2z"/>',
};

export class ShareCtl {
  constructor(audio, getStats) {
    this.audio = audio;
    this.getStats = getStats;   // () => { score, best, snapshotCanvas }
    this.nickname = "";
    this._buildPlatforms();
    this._bind();
  }

  open(stats) {
    this.stats = stats || this.getStats() || { score: 0, best: 0 };
    const nameInput = document.getElementById("share-name");
    nameInput.value = this.nickname;
    this._renderCard();
    this._updateCaption();
  }

  close() {
    const ov = document.getElementById("overlay-share");
    ov.classList.remove("show");
    setTimeout(() => ov.classList.add("hidden"), 340);
  }

  /* ---------------- 平台按钮 ---------------- */

  _buildPlatforms() {
    const wrap = document.getElementById("share-platforms");
    wrap.innerHTML = "";
    for (const p of PLATFORMS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "plat-btn";
      btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[p.id]}</svg><span>${p.name}</span>`;
      btn.addEventListener("click", () => this._shareTo(p));
      wrap.appendChild(btn);
    }
  }

  _bind() {
    document.getElementById("share-name").addEventListener("input", (e) => {
      this.nickname = e.target.value.trim().slice(0, 24);
      this._renderCard();
      this._updateCaption();
    });
    document.getElementById("share-copy").addEventListener("click", () => this._copyLink());
    document.getElementById("share-download").addEventListener("click", () => this._downloadCard());
    const native = document.getElementById("share-native");
    if (navigator.share) {
      native.classList.remove("hidden");
      native.addEventListener("click", () => this._nativeShare());
    }
  }

  caption() {
    const s = this.stats || { score: 0 };
    const tpl = this.nickname ? t("share_caption") : t("share_caption_noname");
    return tpl
      .replace("{name}", this.nickname ? "@" + this.nickname + " " : "")
      .replace("{score}", String(s.score));
  }

  _updateCaption() {
    const el = document.getElementById("share-caption-plain");
    el.textContent = this.caption() + " · " + GAME_URL;
  }

  /* ---------------- 分享动作 ---------------- */

  async _shareTo(p) {
    const text = this.caption();
    const url = GAME_URL;
    const track = (result) => this._track(p.id, result);

    // 卡片型平台：无通用网页分享接口 → 保存卡片 + 复制链接
    if (p.card) {
      await this._downloadCard(true);
      await this._copyLink(true);
      track("card");
      return;
    }

    // 移动端优先系统分享
    if (navigator.share) {
      try {
        await navigator.share({ title: "Pond Feast", text, url });
        track("native");
        return;
      } catch (e) {
        if (e && e.name === "AbortError") { track("cancel"); return; }
        // 失败继续走官方 URL
      }
    }

    const target = p.url(url, text);
    window.open(target, "_blank", "noopener,noreferrer");
    track("web");
  }

  async _nativeShare() {
    try {
      await navigator.share({ title: "Pond Feast", text: this.caption(), url: GAME_URL });
      this._track("native", "ok");
    } catch (e) {
      if (e && e.name !== "AbortError") this._track("native", "fail");
    }
  }

  async _copyLink(silent = false) {
    const field = document.getElementById("share-copy-field");
    const text = this.caption() + " " + GAME_URL;
    field.classList.remove("hidden");
    field.value = text;
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      field.select();
      try { document.execCommand("copy"); } catch (_) { /* noop */ }
    }
    if (!silent) {
      const ui = document.getElementById("share-copy");
      const old = ui.textContent;
      ui.textContent = t("share_copied");
      setTimeout(() => (ui.textContent = old), 1600);
    }
    this._track("copy", silent ? "silent" : "ok");
  }

  _downloadCard(silent = false) {
    const canvas = document.getElementById("share-card-canvas");
    const a = document.createElement("a");
    a.download = "pond-feast-score.png";
    a.href = canvas.toDataURL("image/png");
    a.click();
    if (!silent) this._track("card", "download");
  }

  /* ---------------- 分享卡片绘制 ---------------- */

  /** 截取游戏画面并重绘 1200×630 分享卡片 */
  async _renderCard() {
    const canvas = document.getElementById("share-card-canvas");
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const s = this.stats || { score: 0, best: 0 };

    // 1) 底：游戏实时截图（取不到就用静态底图）
    let bg = null;
    try {
      const src = this.getStats().snapshotCanvas;
      if (src && src.width) bg = src;
    } catch (_) { /* noop */ }
    ctx.clearRect(0, 0, W, H);
    if (bg) {
      // cover 裁剪
      const k = Math.max(W / bg.width, H / bg.height);
      const bw = bg.width * k, bh = bg.height * k;
      ctx.drawImage(bg, (W - bw) / 2, (H - bh) / 2, bw, bh);
    } else {
      const img = new Image();
      img.src = "assets/images/share-card.jpg";
      await img.decode().catch(() => {});
      if (img.width) ctx.drawImage(img, 0, 0, W, H);
      else { ctx.fillStyle = "#123524"; ctx.fillRect(0, 0, W, H); }
    }

    // 2) 压暗 + 底部渐变
    ctx.fillStyle = "rgba(6,18,12,0.28)";
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, H * 0.42, 0, H);
    g.addColorStop(0, "rgba(8,26,16,0)");
    g.addColorStop(1, "rgba(6,20,12,0.88)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 3) 标题与成绩
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffd76e";
    ctx.font = "800 64px 'Comic Sans MS','Segoe UI',sans-serif";
    ctx.fillText("POND FEAST", 60, 128);
    ctx.fillStyle = "#fff6de";
    ctx.font = "700 30px 'Segoe UI',sans-serif";
    ctx.fillText(t("share_card_score"), 62, 178);
    ctx.font = "800 132px 'Comic Sans MS','Segoe UI',sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(20,60,30,0.6)";
    ctx.shadowBlur = 18;
    ctx.fillText(String(s.score), 58, 330);
    ctx.shadowBlur = 0;

    if (s.best) {
      ctx.fillStyle = "rgba(255,246,222,0.85)";
      ctx.font = "700 28px 'Segoe UI',sans-serif";
      ctx.fillText(t("share_card_best") + ": " + s.best, 62, 382);
    }

    // 4) 昵称胶囊
    if (this.nickname) {
      const label = "@" + this.nickname;
      ctx.font = "700 34px 'Segoe UI',sans-serif";
      const w = ctx.measureText(label).width + 56;
      ctx.fillStyle = "rgba(87,168,99,0.92)";
      roundRect(ctx, 56, 420, w, 56, 28);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillText(label, 84, 458);
    }

    // 5) 徽章 + 站址
    try {
      const emb = await loadImage("assets/images/sprites/emblem.png");
      ctx.drawImage(emb, W - 60 - 150, H - 60 - 150, 150, 150);
    } catch (_) { /* noop */ }
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffd76e";
    ctx.font = "800 30px 'Comic Sans MS','Segoe UI',sans-serif";
    ctx.fillText(SITE, W - 60, H - 62);
    ctx.fillStyle = "rgba(255,246,222,0.8)";
    ctx.font = "600 22px 'Segoe UI',sans-serif";
    ctx.fillText(t("share_cta"), W - 60, H - 28);
    ctx.textAlign = "left";
  }

  /* ---------------- 埋点 ---------------- */

  _track(platform, result) {
    this.audio.play("share_pop", { volume: 0.7 });
    const sdk = window.GameSDK;
    if (sdk && sdk.trackCustom) {
      sdk.trackCustom("share", { platform, result, score: (this.stats && this.stats.score) || 0 });
    }
  }
}

/* ---------------------------------------------------------------- 工具 */

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
