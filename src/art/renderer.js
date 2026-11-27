/**
 * POND FEAST · 场景渲染器
 * ------------------------------------------------------------------
 * 每帧把「AI 原创背景 + 手绘荷叶/青蛙/舌头 + 昆虫 + 特效」合成到画布。
 * 内部逻辑分辨率固定 1280×720（设计坐标），按窗口等比缩放 + DPR 适配；
 * 画质档位控制环境粒子数量与阴影质量，保证移动端 60fps。
 */

import { GAME_CONFIG } from "../../config/game.config.js";
import { drawLilyPad, drawFrog, drawTongue, drawBug, drawParticles, drawRipples, drawHalo, drawArrowHint } from "./painter.js";

const DES = GAME_CONFIG.render;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.designW = DES.designWidth;
    this.designH = DES.designHeight;
    this.bgDay = null;
    this.bgNight = null;
    this.quality = "auto";
    this.scaleK = 1;    // 设计坐标 → 画布像素
    this.offX = 0;
    this.offY = 0;
    this.shake = 0;     // 相机震动强度（px）
    this.shakeT = 0;

    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  /** 加载背景图（day/night） */
  async loadBackgrounds() {
    this.bgDay = await loadImage("assets/images/pond-day.jpg");
    this.bgNight = await loadImage("assets/images/pond-night.jpg");
  }

  /** 窗口自适应：等比 cover 布局 + DPR 限制 */
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, DES.maxDpr);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);

    // cover 策略：铺满窗口并保持设计比例（允许裁边）
    const k = Math.max(w / this.designW, h / this.designH);
    this.scaleK = k * dpr;
    this.offX = (this.canvas.width - this.designW * this.scaleK) / 2;
    this.offY = (this.canvas.height - this.designH * this.scaleK) / 2;
  }

  /** 窗口坐标 → 设计坐标 */
  toDesign(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = this.canvas.width / rect.width;
    return {
      x: ((clientX - rect.left) * dpr - this.offX) / this.scaleK,
      y: ((clientY - rect.top) * dpr - this.offY) / this.scaleK,
    };
  }

  /** 触发相机震动（受设置中的特效开关约束） */
  kick(amount) {
    const k = this.shakeScale === undefined ? 1 : this.shakeScale;
    this.shake = Math.max(this.shake, amount * k);
    this.shakeT = 0;
  }

  /**
   * 渲染一帧。
   * st: { theme, time, frog, bugs, tongue, particles, ripples, halos, arrow, quality }
   */
  render(st) {
    const { ctx } = this;
    const W = this.canvas.width, H = this.canvas.height;

    // 底色（图片加载前的兜底，也是镜头晃出边时的补边色）
    ctx.fillStyle = st.theme === "night" ? "#0a1330" : "#8ec8e8";
    ctx.fillRect(0, 0, W, H);

    // 相机震动偏移
    this.shakeT += 1 / 60;
    this.shake = Math.max(0, this.shake - GAME_CONFIG.camera.shakeDecay * this.shake * (1 / 60) - 0.02);
    const shx = this.shake > 0.1 ? (Math.random() * 2 - 1) * this.shake : 0;
    const shy = this.shake > 0.1 ? (Math.random() * 2 - 1) * this.shake : 0;

    ctx.save();
    ctx.translate(this.offX + shx * this.scaleK, this.offY + shy * this.scaleK);
    ctx.scale(this.scaleK, this.scaleK);

    // 背景图（超出设计区的部分由 cover 裁剪自然处理）
    const bg = st.theme === "night" ? this.bgNight : this.bgDay;
    if (bg) {
      const k = Math.max(this.designW / bg.width, this.designH / bg.height);
      const bw = bg.width * k, bh = bg.height * k;
      ctx.drawImage(bg, (this.designW - bw) / 2 - shx, (this.designH - bh) / 2 - shy, bw, bh);
    }

    // 昼夜氛围遮罩
    if (st.theme === "night") {
      ctx.fillStyle = "rgba(8,14,44,0.12)";
      ctx.fillRect(-shx - 8, -shy - 8, this.designW + 16, this.designH + 16);
    }

    /* ---------- 荷叶与青蛙 ---------- */
    const f = st.frog;
    drawLilyPad(ctx, f.x, f.y + 6, 118, st.time, st.theme);
    drawFrog(ctx, {
      x: f.x, y: f.y, s: 1,
      lookX: f.lookX, lookY: f.lookY,
      blink: f.blink, mouthOpen: f.mouthOpen,
      squash: f.squash, stun: f.stun,
      lean: f.lean || 0,
      t: st.time, theme: st.theme,
    });

    /* ---------- 舌头 ---------- */
    if (st.tongue && st.tongue.active) {
      drawTongue(ctx, {
        mouth: { x: st.tongue.mx, y: st.tongue.my },
        tip: { x: st.tongue.tx, y: st.tongue.ty },
        w: st.tongue.w,
      });
      // 舌尖叼住的猎物
      if (st.tongue.carry) {
        const c = st.tongue.carry;
        drawBug(ctx, { x: st.tongue.tx, y: st.tongue.ty, ang: st.time * 3, t: st.time, wing: 0, kind: c.kind, scale: 0.9 });
      }
    }

    /* ---------- 昆虫（远→近排序） ---------- */
    const bugs = st.bugs.slice().sort((a, b) => a.z - b.z);
    for (const b of bugs) {
      // 阴影（投在水面上的柔影）
      if (this.quality !== "fast") {
        const sy2 = Math.min(this.designH * 0.9, b.y + 120);
        this.ctx.save();
        this.ctx.globalAlpha = 0.14;
        this.ctx.fillStyle = "#06263c";
        this.ctx.beginPath();
        this.ctx.ellipse(b.x, sy2, 16, 5, 0, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.restore();
      }
      drawBug(ctx, { x: b.x, y: b.y, ang: b.ang, t: st.time, wing: b.wingPhase, kind: b.kind, scale: b.kind === "gold" ? 1.06 : 1 });

      // 金蝇拖尾星光
      if (b.kind === "gold" && b.trail) drawParticles(ctx, b.trail);
    }

    /* ---------- 特效层 ---------- */
    drawParticles(ctx, st.particles);
    drawRipples(ctx, st.ripples, st.theme === "night");

    // 提示光环（首只苍蝇引导 / 可拾取强调）
    for (const h of st.halos) drawHalo(ctx, h);

    // 指向箭头（闲置引导）
    if (st.arrow) drawArrowHint(ctx, st.arrow.x, st.arrow.y, st.time, st.arrow.dir || -1);

    /* ---------- 环境粒子（萤火虫/花粉） ---------- */
    this.drawAmbient(ctx, st);

    // 夜晚暗角
    if (st.theme === "night") {
      const g = ctx.createRadialGradient(this.designW / 2, this.designH * 0.46, this.designH * 0.34, this.designW / 2, this.designH * 0.5, this.designW * 0.72);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(2,6,20,0.4)");
      ctx.fillStyle = g;
      ctx.fillRect(-shx - 8, -shy - 8, this.designW + 16, this.designH + 16);
    }

    ctx.restore();
  }

  /** 环境粒子：白天花粉絮（数量随画质），夜晚萤火虫（呼吸辉光） */
  drawAmbient(ctx, st) {
    if (this.quality === "fast") return;
    const night = st.theme === "night";
    const count = this.quality === "high" ? 14 : 8;
    for (let i = 0; i < count; i++) {
      // 用索引驱动伪随机轨迹（避免每帧 Math.random 闪烁）
      const seed = i * 97.31;
      const px = ((Math.sin(seed) * 0.5 + 0.5) * this.designW + Math.sin(st.time * (0.12 + (i % 5) * 0.024) + seed) * 46);
      const py = ((Math.cos(seed * 1.7) * 0.5 + 0.5) * this.designH * 0.7 + Math.cos(st.time * (0.16 + (i % 3) * 0.03) + seed) * 30);
      const tw = 0.4 + Math.sin(st.time * (1.4 + i * 0.37) + seed) * 0.5;
      if (night) {
        // 萤火虫：呼吸辉光
        const a = Math.max(0, tw) * 0.85;
        ctx.save();
        ctx.globalAlpha = a;
        radialFillLocal(ctx, px, py, 0, 9, [[0, "rgba(255,248,200,0.95)"], [0.35, "rgba(255,222,110,0.55)"], [1, "rgba(255,222,110,0)"]]);
        ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255,255,230,0.95)";
        ctx.beginPath(); ctx.arc(px, py, 1.7, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else {
        // 花粉絮：极淡光点
        ctx.save();
        ctx.globalAlpha = Math.max(0.06, tw * 0.16);
        ctx.fillStyle = "#fff8d8";
        ctx.beginPath(); ctx.arc(px, py, 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
  }
}

/* ---------------------------------------------------------------- 工具 */

function radialFillLocal(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [p, c] of stops) g.addColorStop(p, c);
  ctx.fillStyle = g;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
