/**
 * POND FEAST · 美术画师（纯 Canvas 手绘）
 * ------------------------------------------------------------------
 * 本文件是美术红线的核心：青蛙 / 苍蝇 / 金苍蝇 / 黄蜂 / 荷叶 / 特效
 * 全部使用「贝塞尔有机造型 + 多层渐变材质 + 光影层次」逐层绘制，
 * 每个单位都有完整结构（躯干/四肢/五官/翅膀/纹理），杜绝任何
 * 几何图形拼接感。所有函数都在 renderer 设置好的设计坐标系内工作。
 */

/* ============================================================ 工具 */

/** 以 (x,y) 为中心的径向渐变填充 */
function radialFill(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [p, c] of stops) g.addColorStop(p, c);
  ctx.fillStyle = g;
}

/** 垂直/角度线性渐变 */
function linearFill(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [p, c] of stops) g.addColorStop(p, c);
  ctx.fillStyle = g;
}

/** 柔和投影（椭圆软阴影，非硬边矩形） */
function softShadow(ctx, x, y, rx, ry, color, alpha) {
  ctx.save();
  radialFill(ctx, x, y, 0, Math.max(rx, ry), [
    [0, color.replace("ALPHA", alpha)],
    [0.72, color.replace("ALPHA", alpha * 0.55)],
    [1, color.replace("ALPHA", 0)],
  ]);
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function mix(c1, c2, k) {
  const p = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const [r1, g1, b1] = p(c1), [r2, g2, b2] = p(c2);
  return `rgb(${Math.round(r1 + (r2 - r1) * k)},${Math.round(g1 + (g2 - g1) * k)},${Math.round(b1 + (b2 - b1) * k)})`;
}

/* ============================================================ 荷叶 */

/**
 * 绘制青蛙脚下的荷叶：辐射渐变叶面 + 缺口 + 放射叶脉 + 立体边缘。
 */
export function drawLilyPad(ctx, x, y, r, t, theme) {
  const night = theme === "night";
  const breathe = 1 + Math.sin(t * 1.4) * 0.006; // 微微浮动

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(breathe, breathe);

  // 水面涟漪环（静态淡环 ×2）
  ctx.globalAlpha = night ? 0.2 : 0.32;
  ctx.strokeStyle = night ? "#8fb7de" : "#e8f6ff";
  ctx.lineWidth = 2.4;
  for (const rr of [r * 1.28, r * 1.52]) {
    ctx.beginPath();
    ctx.ellipse(0, r * 0.22, rr, rr * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 叶下暗影
  softShadow(ctx, 0, r * 0.24, r * 1.06, r * 0.34, "rgba(9,34,20,ALPHA)", night ? 0.5 : 0.38);

  // 叶面主体（带缺口的心形轮廓，贝塞尔绘制）
  const notch = 0.36; // 缺口角度
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, r, Math.PI * (0.5 + notch / 2), Math.PI * (1.5 - notch / 2));
  ctx.closePath();
  radialFill(ctx, -r * 0.28, -r * 0.34, r * 0.1, r * 1.25, night
    ? [[0, "#4d7a54"], [0.55, "#39613f"], [1, "#234227"]]
    : [[0, "#a9d977"], [0.52, "#7cba58"], [1, "#4d8a41"]]);
  ctx.fill();

  // 叶面立体卷边（上缘亮、下缘暗）
  ctx.save();
  ctx.clip();
  linearFill(ctx, 0, -r, 0, r, [
    [0, "rgba(255,255,240,0.28)"],
    [0.34, "rgba(255,255,240,0.05)"],
    [0.78, "rgba(10,40,20,0.12)"],
    [1, "rgba(6,28,14,0.34)"],
  ]);
  ctx.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
  ctx.restore();

  // 放射叶脉（细弯线，手绘感）
  ctx.strokeStyle = night ? "rgba(180,220,170,0.14)" : "rgba(24,80,40,0.26)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.62 + (i / 9) * (2 - 0.24)) + 0.12;
    const a2 = a + 0.07;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(
      Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5 - r * 0.08,
      Math.cos(a2) * r * 0.94, Math.sin(a2) * r * 0.94
    );
    ctx.stroke();
  }

  // 中央叶芯凹陷
  radialFill(ctx, 0, -r * 0.05, 0, r * 0.3, [
    [0, night ? "rgba(8,30,16,0.4)" : "rgba(30,90,44,0.3)"],
    [1, "rgba(30,90,44,0)"],
  ]);
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.05, r * 0.3, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/* ============================================================ 青蛙 */

/**
 * 绘制主角青蛙。
 * state: {
 *   x, y          底部锚点（荷叶中心上方）
 *   s             缩放
 *   lookX,lookY   视线目标（设计坐标）
 *   blink         0~1 眨眼程度
 *   mouthOpen     0~1 张嘴程度
 *   squash        0~1 压扁/起跳拉伸
 *   stun          被蜇剩余时间 0~1
 *   t             全局时间
 *   theme         day|night
 * }
 */
export function drawFrog(ctx, st) {
  const { x, y, s, lookX, lookY, blink, mouthOpen, squash, stun, t, theme } = st;
  const night = theme === "night";

  // 材质基色（昼夜微调）
  const skinA = night ? "#7d9a5e" : "#9ec267";
  const skinB = night ? "#4e6b3c" : "#6f9a45";
  const skinDark = night ? "#33491f" : "#4a7030";
  const bellyA = night ? "#e9e0c8" : "#fbf3dd";
  const bellyB = night ? "#c9bda0" : "#eadbb6";

  ctx.save();
  ctx.translate(x, y);
  // 弹舌方向倾斜：lean ∈ [-1,1]，向左右弹舌时身体绕脚底轻微倾过去，方向感更强
  ctx.rotate((st.lean || 0) * 0.13);

  // 呼吸 + 起跳压扁拉伸（squash>0 为压扁蓄力）
  const breathe = Math.sin(t * 2.1) * 0.014;
  const sx = 1 + squash * 0.12 - breathe * 0.5 + stun * Math.sin(t * 40) * 0.02;
  const sy = 1 - squash * 0.1 + breathe;
  ctx.scale(s * sx, s * sy);

  // 身体投影
  softShadow(ctx, 0, 8, 86, 20, "rgba(8,30,16,ALPHA)", night ? 0.5 : 0.4);

  /* ---------- 后腿（两侧蜷坐的大腿 + 脚掌） ---------- */
  drawHindLeg(ctx, -52, -14, 1, skinA, skinB, skinDark, bellyA);
  drawHindLeg(ctx, 52, -14, -1, skinA, skinB, skinDark, bellyA);

  /* ---------- 躯干 ---------- */
  ctx.beginPath();
  // 胖豆形躯干（底部宽、顶部收进头部）
  ctx.moveTo(-64, 2);
  ctx.bezierCurveTo(-70, -46, -44, -78, 0, -80);
  ctx.bezierCurveTo(44, -78, 70, -46, 64, 2);
  ctx.bezierCurveTo(58, 22, 34, 30, 0, 30);
  ctx.bezierCurveTo(-34, 30, -58, 22, -64, 2);
  ctx.closePath();
  // 主体：上亮下暗的体积渐变
  linearFill(ctx, 0, -84, 0, 30, [
    [0, mix(skinA, "#ffffff", 0.22)],
    [0.42, skinA],
    [1, skinB],
  ]);
  ctx.fill();
  // 侧缘环境光遮蔽
  ctx.save();
  ctx.clip();
  radialFill(ctx, 0, 34, 20, 96, [
    [0, "rgba(20,40,20,0.34)"],
    [1, "rgba(20,40,20,0)"],
  ]);
  ctx.beginPath();
  ctx.ellipse(0, 34, 96, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  // 背部斑点纹理（随机固定分布的手绘斑点）
  drawSpots(ctx, skinDark, night);
  // 顶部 rim light（左上来光）
  linearFill(ctx, -30, -86, 20, -40, [
    [0, "rgba(255,255,235,0.4)"],
    [1, "rgba(255,255,235,0)"],
  ]);
  ctx.fillRect(-80, -90, 160, 60);
  ctx.restore();

  /* ---------- 肚皮 ---------- */
  ctx.beginPath();
  ctx.ellipse(0, 2, 44, 34, 0, 0, Math.PI * 2);
  radialFill(ctx, -8, -10, 6, 62, [
    [0, mix(bellyA, "#ffffff", 0.35)],
    [0.6, bellyA],
    [1, bellyB],
  ]);
  ctx.fill();
  // 肚皮横纹（极淡的褶皱弧线）
  ctx.strokeStyle = "rgba(150,120,70,0.16)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(0, -14 + i * 14, 34 + i * 6, 0.42, Math.PI - 0.42);
    ctx.stroke();
  }

  /* ---------- 前臂（撑地小手） ---------- */
  drawForeArm(ctx, -34, 18, 1, skinA, skinB, skinDark);
  drawForeArm(ctx, 34, 18, -1, skinA, skinB, skinDark);

  /* ---------- 头部（与躯干融合，略前倾） ---------- */
  ctx.beginPath();
  ctx.ellipse(0, -72, 56, 38, 0, 0, Math.PI * 2);
  linearFill(ctx, 0, -110, 0, -40, [
    [0, mix(skinA, "#ffffff", 0.18)],
    [0.6, skinA],
    [1, skinB],
  ]);
  ctx.fill();

  /* ---------- 眼睛（双凸起 + 视线追踪 + 眨眼） ---------- */
  const lookA = Math.atan2(lookY - (y - 96 * s), lookX - x);
  drawEye(ctx, -26, -102, 21, lookA, blink, night);
  drawEye(ctx, 26, -102, 21, lookA, blink, night);

  /* ---------- 脸颊腮红 ---------- */
  ctx.globalAlpha = night ? 0.25 : 0.5;
  radialFill(ctx, -40, -74, 0, 12, [[0, "rgba(255,140,120,0.75)"], [1, "rgba(255,140,120,0)"]]);
  ctx.beginPath(); ctx.ellipse(-40, -74, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
  radialFill(ctx, 40, -74, 0, 12, [[0, "rgba(255,140,120,0.75)"], [1, "rgba(255,140,120,0)"]]);
  ctx.beginPath(); ctx.ellipse(40, -74, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;

  /* ---------- 鼻孔 ---------- */
  ctx.fillStyle = night ? "rgba(20,40,20,0.8)" : "rgba(40,70,30,0.85)";
  ctx.beginPath(); ctx.ellipse(-9, -82, 2.1, 2.8, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(9, -82, 2.1, 2.8, 0.2, 0, Math.PI * 2); ctx.fill();

  /* ---------- 嘴（微笑 / 张嘴吐舌） ---------- */
  drawMouth(ctx, 0, -58, mouthOpen, night);

  /* ---------- 被蜇眩晕（头顶转圈的小星星，非几何占位——为造型星星） ---------- */
  if (stun > 0.02) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, stun * 1.6);
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + (i / 3) * Math.PI * 2;
      const sx2 = Math.cos(a) * 34;
      const sy2 = -128 + Math.sin(a) * 9;
      drawStar(ctx, sx2, sy2, 6.5, "#ffd76e", "#b97e1c");
    }
    ctx.restore();
  }

  ctx.restore();
}

/** 后腿：大腿肌理 + 三趾脚掌 */
function drawHindLeg(ctx, x, y, dir, skinA, skinB, skinDark, bellyA) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // 大腿（饱满的贝塞尔水滴形）
  ctx.beginPath();
  ctx.moveTo(-6, -26);
  ctx.bezierCurveTo(-34, -40, -62, -18, -58, 10);
  ctx.bezierCurveTo(-55, 28, -30, 34, -8, 26);
  ctx.bezierCurveTo(4, 20, 8, -12, -6, -26);
  ctx.closePath();
  linearFill(ctx, -60, -40, -4, 34, [
    [0, mix(skinA, "#ffffff", 0.16)],
    [0.5, skinA],
    [1, skinB],
  ]);
  ctx.fill();
  ctx.strokeStyle = skinDark;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.globalAlpha = 1;
  // 腿部高光
  radialFill(ctx, -38, -18, 0, 20, [[0, "rgba(255,255,235,0.32)"], [1, "rgba(255,255,235,0)"]]);
  ctx.beginPath(); ctx.ellipse(-38, -18, 20, 14, -0.5, 0, Math.PI * 2); ctx.fill();

  // 脚掌（三根带肉垫的脚趾）
  drawFoot(ctx, -18, 30, skinA, skinB);
  ctx.restore();
}

/** 脚趾：三瓣圆头脚趾 */
function drawFoot(ctx, x, y, skinA, skinB) {
  ctx.save();
  ctx.translate(x, y);
  for (const [dx, ang, len] of [[-8, -0.5, 13], [0, 0, 16], [9, 0.4, 13]]) {
    ctx.save();
    ctx.translate(dx, 0);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.quadraticCurveTo(len * 0.7, -7, len, 0);
    ctx.quadraticCurveTo(len * 0.7, 6, 0, 4);
    ctx.closePath();
    linearFill(ctx, 0, -6, len, 6, [[0, skinA], [1, skinB]]);
    ctx.fill();
    // 趾尖肉垫
    radialFill(ctx, len - 3, 0, 0, 6.5, [[0, mix(skinA, "#ffd9c0", 0.4)], [1, "rgba(255,180,150,0)"]]);
    ctx.beginPath(); ctx.ellipse(len - 3, 0, 6.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** 前臂：撑地的小手臂 + 手掌 */
function drawForeArm(ctx, x, y, dir, skinA, skinB, skinDark) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  // 手臂
  ctx.beginPath();
  ctx.moveTo(6, -14);
  ctx.bezierCurveTo(16, -4, 14, 8, 6, 14);
  ctx.bezierCurveTo(-2, 20, -10, 16, -10, 8);
  ctx.bezierCurveTo(-10, 0, -2, -12, 6, -14);
  ctx.closePath();
  linearFill(ctx, 0, -16, 0, 18, [[0, mix(skinA, "#ffffff", 0.2)], [1, skinB]]);
  ctx.fill();
  // 手掌三趾
  drawFoot(ctx, 0, 16, skinA, skinB);
  ctx.restore();
}

/** 背部手绘斑点（固定伪随机分布） */
function drawSpots(ctx, color, night) {
  const spots = [
    [-30, -56, 7], [-8, -66, 5], [22, -52, 6], [40, -30, 5],
    [-46, -26, 5], [12, -30, 4.4], [-20, -18, 3.8], [30, -8, 4.2],
  ];
  ctx.fillStyle = color;
  ctx.globalAlpha = night ? 0.3 : 0.26;
  for (const [sx, sy, r] of spots) {
    ctx.beginPath();
    ctx.ellipse(sx, sy, r, r * 0.78, sx * 0.02, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** 眼睛：眼丘 + 巩膜渐变 + 虹膜 + 瞳孔追视 + 高光 + 眨眼眼皮 */
function drawEye(ctx, x, y, r, lookA, blink, night) {
  ctx.save();
  ctx.translate(x, y);

  // 眼丘（皮肤鼓包）
  ctx.beginPath();
  ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
  linearFill(ctx, -r, -r - 6, r, r + 6, [
    [0, mix("#9ec267", "#ffffff", 0.24)],
    [0.7, "#8bb357"],
    [1, "#5d8339"],
  ]);
  if (night) {
    linearFill(ctx, -r, -r - 6, r, r + 6, [
      [0, mix("#7d9a5e", "#ffffff", 0.2)],
      [0.7, "#6a8a4c"],
      [1, "#41582c"],
    ]);
  }
  ctx.fill();

  // 眼白（巩膜）
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  radialFill(ctx, -r * 0.25, -r * 0.3, r * 0.1, r * 1.35, [
    [0, "#ffffff"],
    [0.72, "#f6f1e2"],
    [1, night ? "#b9ae94" : "#cfc4a4"],
  ]);
  ctx.fill();

  // 瞳孔（追视）
  const px = Math.cos(lookA) * r * 0.34;
  const py = Math.sin(lookA) * r * 0.34;
  ctx.beginPath();
  ctx.arc(px, py, r * 0.52, 0, Math.PI * 2);
  radialFill(ctx, px - 2, py - 2, 1, r * 0.62, [
    [0, "#3d2f14"],
    [0.55, "#20180a"],
    [1, "#0c0903"],
  ]);
  ctx.fill();
  // 琥珀虹膜环
  ctx.strokeStyle = night ? "rgba(200,160,60,0.7)" : "rgba(218,164,52,0.9)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(px, py, r * 0.52, 0, Math.PI * 2);
  ctx.stroke();

  // 双高光
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.beginPath();
  ctx.arc(px - r * 0.2, py - r * 0.24, r * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.beginPath();
  ctx.arc(px + r * 0.16, py + r * 0.2, r * 0.08, 0, Math.PI * 2);
  ctx.fill();

  // 眨眼眼皮（肤色眼睑从上滑下）
  if (blink > 0.01) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r + 0.5, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = night ? "#6a8a4c" : "#8bb357";
    const lidH = r * 2 * blink;
    ctx.beginPath();
    ctx.ellipse(0, -r + lidH * 0.5, r + 2, lidH * 0.62 + 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // 眼睑缘线
    ctx.strokeStyle = "rgba(40,70,30,0.5)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-r, -r + lidH);
    ctx.quadraticCurveTo(0, -r + lidH + 3, r, -r + lidH);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

/** 嘴：闭合为微笑弧线；张嘴为口腔 + 上下唇 */
function drawMouth(ctx, x, y, open, night) {
  ctx.save();
  ctx.translate(x, y);
  const w = 40; // 半宽

  if (open < 0.06) {
    // 微笑（双层弧线增加厚度）
    ctx.strokeStyle = night ? "rgba(24,44,22,0.9)" : "rgba(40,66,26,0.9)";
    ctx.lineWidth = 3.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-w, -2);
    ctx.quadraticCurveTo(0, 12, w, -2);
    ctx.stroke();
    // 嘴角小涡
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-w - 3, 2, 3.4, Math.PI * 0.15, Math.PI * 1.15);
    ctx.stroke();
  } else {
    const openH = open * 26;
    // 口腔（暗红渐变 + 舌根阴影）
    ctx.beginPath();
    ctx.moveTo(-w, 0);
    ctx.quadraticCurveTo(0, openH * 1.5, w, 0);
    ctx.quadraticCurveTo(0, -openH * 0.9, -w, 0);
    ctx.closePath();
    radialFill(ctx, 0, openH * 0.4, 4, w * 1.15, [
      [0, "#7e2c26"],
      [0.6, "#5e1e1c"],
      [1, "#41120f"],
    ]);
    ctx.fill();
    // 口腔内舌根
    radialFill(ctx, 0, openH * 0.7, 2, 26, [
      [0, "rgba(255,150,140,0.5)"],
      [1, "rgba(255,150,140,0)"],
    ]);
    ctx.beginPath();
    ctx.ellipse(0, openH * 0.55, 20, openH * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    // 上唇缘
    ctx.strokeStyle = night ? "#1a3620" : "#2e4a1e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-w, 0);
    ctx.quadraticCurveTo(0, -openH * 0.9, w, 0);
    ctx.stroke();
    // 下唇缘
    ctx.beginPath();
    ctx.moveTo(-w, 0);
    ctx.quadraticCurveTo(0, openH * 1.5, w, 0);
    ctx.stroke();
  }
  ctx.restore();
}

/** 造型五角星（眩晕特效用，非占位几何） */
function drawStar(ctx, x, y, r, fill, stroke) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.4);
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a1 = -Math.PI / 2 + (i / 5) * Math.PI * 2;
    const a2 = a1 + Math.PI / 5;
    ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
    ctx.lineTo(Math.cos(a2) * r * 0.46, Math.sin(a2) * r * 0.46);
  }
  ctx.closePath();
  radialFill(ctx, 0, 0, 0, r, [[0, "#fff6cf"], [1, fill]]);
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

/* ============================================================ 舌头 */

/**
 * 舌头：从嘴到舌尖的贝塞尔带 + 湿润高光 + 立体阴影边。
 * state: { mouth:{x,y}, tip:{x,y}, w } 设计坐标；w=宽度
 */
export function drawTongue(ctx, st) {
  const { mouth, tip, w } = st;
  const dx = tip.x - mouth.x, dy = tip.y - mouth.y;
  const len = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);
  const bow = Math.sin(Math.min(1, len / 420) * Math.PI) * 14; // 中段下坠

  ctx.save();
  ctx.translate(mouth.x, mouth.y);
  ctx.rotate(ang);

  // 主体（上下两条贝塞尔围出的舌头带）
  const halfW = w / 2;
  ctx.beginPath();
  ctx.moveTo(0, -halfW * 0.7);
  ctx.quadraticCurveTo(len * 0.5, bow - halfW, len - 8, -halfW * 0.92);
  ctx.quadraticCurveTo(len + w * 0.62, 0, len - 8, halfW * 0.92);
  ctx.quadraticCurveTo(len * 0.5, bow + halfW, 0, halfW * 0.7);
  ctx.closePath();
  // 湿润肉质渐变（根深尖亮）
  linearFill(ctx, 0, 0, len, 0, [
    [0, "#a44e42"],
    [0.3, "#c46a58"],
    [0.75, "#d97e6a"],
    [1, "#e88f78"],
  ]);
  ctx.fill();
  // 下缘环境阴影
  ctx.save();
  ctx.clip();
  linearFill(ctx, 0, -halfW, 0, halfW, [
    [0, "rgba(255,255,255,0.3)"],
    [0.4, "rgba(255,255,255,0)"],
    [1, "rgba(90,20,20,0.36)"],
  ]);
  ctx.fillRect(0, -halfW * 2, len + w, halfW * 4);
  // 中线高光（湿滑反光带）
  ctx.strokeStyle = "rgba(255,220,210,0.5)";
  ctx.lineWidth = Math.max(2, halfW * 0.28);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(10, -halfW * 0.18);
  ctx.quadraticCurveTo(len * 0.5, bow - halfW * 0.1, len * 0.86, -halfW * 0.12);
  ctx.stroke();
  ctx.restore();

  // 舌尖（泪滴状圆润端头）
  ctx.beginPath();
  ctx.ellipse(len - w * 0.16, bow * 0.4, w * 0.62, w * 0.56, 0, 0, Math.PI * 2);
  radialFill(ctx, len - w * 0.3, bow * 0.4 - w * 0.2, 2, w * 0.8, [
    [0, "#f4a58c"],
    [0.6, "#e08a72"],
    [1, "#b85a4c"],
  ]);
  ctx.fill();
  // 舌尖高光点
  ctx.fillStyle = "rgba(255,235,225,0.65)";
  ctx.beginPath();
  ctx.ellipse(len - w * 0.34, bow * 0.4 - w * 0.2, w * 0.16, w * 0.1, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/* ============================================================ 昆虫 */

/**
 * 通用小虫绘制。
 * kind: "fly" | "gold" | "wasp"
 * st: { x,y, ang(朝向), t, wing(翅相位 0~1), scale, dead }
 */
export function drawBug(ctx, st) {
  const { x, y, ang, t, wing, scale = 1, kind } = st;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(scale, scale);

  if (kind === "fly") drawFlyBody(ctx, t, wing, false);
  else if (kind === "gold") drawFlyBody(ctx, t, wing, true);
  else drawWaspBody(ctx, t, wing);

  ctx.restore();
}

/** 家蝇/金苍蝇身体：复眼 + 胸腹 + 翅 + 腿 */
function drawFlyBody(ctx, t, wing, gold) {
  const bodyA = gold ? "#ffd76e" : "#3d4a63";
  const bodyB = gold ? "#c98a1e" : "#22293d";
  const sheen = gold ? "rgba(255,250,220,0.95)" : "rgba(160,200,255,0.5)";
  const eyeC = gold ? "#8a4a10" : "#8e2f3a";

  // 环境光晕（金蝇更亮）
  if (gold) {
    radialFill(ctx, 0, 0, 0, 30, [[0, "rgba(255,214,90,0.4)"], [1, "rgba(255,214,90,0)"]]);
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
  }

  // ---- 翅膀（两片半透明膜翅，带脉纹，快速拍动） ----
  const flap = Math.sin(t * 60) * 0.55;
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(-2, -3 * dir * 0.4);
    ctx.rotate(dir * (0.5 + flap));
    ctx.beginPath();
    // 有机翼形（贝塞尔）
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(10, -16, 26, -20, 30, -8);
    ctx.bezierCurveTo(32, 0, 22, 6, 8, 4);
    ctx.closePath();
    linearFill(ctx, 0, 0, 30, -12, [
      [0, gold ? "rgba(255,244,200,0.5)" : "rgba(220,240,255,0.42)"],
      [0.7, gold ? "rgba(255,230,150,0.28)" : "rgba(190,220,250,0.2)"],
      [1, "rgba(255,255,255,0.06)"],
    ]);
    ctx.fill();
    // 翅脉
    ctx.strokeStyle = gold ? "rgba(200,150,40,0.4)" : "rgba(120,160,200,0.35)";
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(2, 0); ctx.quadraticCurveTo(16, -9, 27, -7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2, 0); ctx.quadraticCurveTo(14, -3, 26, -1); ctx.stroke();
    ctx.restore();
  }

  // ---- 腿（三对纤细足） ----
  ctx.strokeStyle = gold ? "#7a5410" : "#181d2c";
  ctx.lineWidth = 1.4;
  ctx.lineCap = "round";
  const legT = Math.sin(t * 22) * 1.2;
  for (const [sx, sy, ex, ey, cx, cy] of [
    [2, 2, 12, 11, 8, 8], [0, 4, 6, 14, 4, 9], [-2, 4, -2, 13, -2, 9],
    [-6, 2, -14, 10 + legT, -10, 7], [-8, 0, -17, 6 + legT, -12, 3],
  ]) {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.stroke();
  }

  // ---- 腹部（条纹椭圆） ----
  ctx.save();
  ctx.rotate(-0.12);
  ctx.beginPath();
  ctx.ellipse(-9, 1, 12, 8.4, 0, 0, Math.PI * 2);
  linearFill(ctx, -20, -6, 2, 8, [
    [0, bodyB],
    [1, bodyA],
  ]);
  ctx.fill();
  if (!gold) {
    // 家蝇腹部银灰条纹
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "rgba(190,205,230,0.34)";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(-15 + i * 5, 1, 1.8, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    // 金蝇腹部高光斑
    ctx.fillStyle = "rgba(255,255,235,0.5)";
    ctx.beginPath(); ctx.ellipse(-13, -2, 4, 2.4, -0.4, 0, Math.PI * 2); ctx.fill();
  }
  // 腹部金属光泽
  radialFill(ctx, -12, -3, 0, 8, [[0, sheen], [1, "rgba(255,255,255,0)"]]);
  ctx.beginPath(); ctx.ellipse(-12, -3, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // ---- 胸部 ----
  ctx.beginPath();
  ctx.ellipse(4, 0, 7.4, 6.4, 0, 0, Math.PI * 2);
  radialFill(ctx, 3, -2, 1, 10, [
    [0, mix(gold ? "#ffe28a" : "#4d5c7a", "#ffffff", 0.3)],
    [0.6, bodyA],
    [1, bodyB],
  ]);
  ctx.fill();

  // ---- 头部 + 复眼 ----
  ctx.beginPath();
  ctx.arc(12, -1, 5.4, 0, Math.PI * 2);
  radialFill(ctx, 11, -3, 1, 7, [
    [0, gold ? "#7a5210" : "#2c3450"],
    [1, gold ? "#4a2f06" : "#161b2c"],
  ]);
  ctx.fill();
  // 两颗大红复眼
  for (const dy of [-2.6, 1.6]) {
    ctx.beginPath();
    ctx.ellipse(13.4, -1 + dy * 0.55, 3.4, 2.7, dy * 0.2, 0, Math.PI * 2);
    radialFill(ctx, 12.6, -3 + dy * 0.4, 0.5, 4.6, [
      [0, mix(eyeC, "#ff8090", 0.5)],
      [0.55, eyeC],
      [1, mix(eyeC, "#000000", 0.5)],
    ]);
    ctx.fill();
    // 复眼高光
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath();
    ctx.ellipse(12.4, -2.4 + dy * 0.4, 1, 0.7, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // 触角
  ctx.strokeStyle = gold ? "#7a5410" : "#181d2c";
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(14, -4); ctx.quadraticCurveTo(17, -7, 19, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14.6, -2.6); ctx.quadraticCurveTo(18, -4, 20, -2.6); ctx.stroke();
}

/** 黄蜂：黄黑警戒条纹 + 尖刺 + 恼怒眉眼 */
function drawWaspBody(ctx, t, wing) {
  // 警戒光晕
  radialFill(ctx, 0, 0, 0, 26, [[0, "rgba(255,190,60,0.26)"], [1, "rgba(255,190,60,0)"]]);
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();

  // 翅（更窄更利落）
  const flap = Math.sin(t * 68) * 0.5;
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.rotate(dir * (0.55 + flap));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(8, -14, 22, -18, 26, -7);
    ctx.bezierCurveTo(27, 0, 18, 4, 6, 3);
    ctx.closePath();
    linearFill(ctx, 0, 0, 26, -10, [
      [0, "rgba(255,240,190,0.45)"],
      [1, "rgba(255,220,140,0.1)"],
    ]);
    ctx.fill();
    ctx.restore();
  }

  // 腿
  ctx.strokeStyle = "#241a06";
  ctx.lineWidth = 1.4;
  ctx.lineCap = "round";
  for (const [sx, sy, ex, ey, cx, cy] of [
    [2, 2, 12, 10, 8, 7], [0, 4, 5, 13, 3, 9], [-3, 4, -10, 12, -7, 9],
  ]) {
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
  }

  // 腹部（黄黑条纹 + 蜇针）
  ctx.save();
  ctx.rotate(-0.14);
  ctx.beginPath();
  ctx.ellipse(-8, 1, 13, 8.6, 0, 0, Math.PI * 2);
  linearFill(ctx, -20, -6, 4, 8, [[0, "#f5b52a"], [1, "#ffd76e"]]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#20160a";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(-16 + i * 6.4, 1, 2.4, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // 蜇针
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(-26.5, 0.6);
  ctx.lineTo(-19.4, 3);
  ctx.closePath();
  ctx.fillStyle = "#2c1e08";
  ctx.fill();
  ctx.restore();

  // 胸部（绒毛质感：短弧线）
  ctx.beginPath();
  ctx.ellipse(4, 0, 7.6, 6.6, 0, 0, Math.PI * 2);
  radialFill(ctx, 3, -2, 1, 10, [[0, "#8a5a1a"], [0.6, "#6b4310"], [1, "#42280a"]]);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,215,130,0.4)";
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 5; i++) {
    const a = -1 + i * 0.5;
    ctx.beginPath();
    ctx.moveTo(4 + Math.cos(a) * 6, Math.sin(a) * 5);
    ctx.lineTo(4 + Math.cos(a) * 8.4, Math.sin(a) * 7.2);
    ctx.stroke();
  }

  // 头（黑亮）+ 恼怒红眼 + 触角
  ctx.beginPath();
  ctx.arc(12, -1, 5.6, 0, Math.PI * 2);
  radialFill(ctx, 11, -3, 1, 7, [[0, "#4a3410"], [1, "#1c1204"]]);
  ctx.fill();
  for (const dy of [-2.4, 1.8]) {
    ctx.beginPath();
    ctx.ellipse(13.6, -1 + dy * 0.6, 2.6, 2, dy * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = dy < 0 ? "#c8342e" : "#a02a24";
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.beginPath();
    ctx.ellipse(12.8, -2.2 + dy * 0.4, 0.8, 0.55, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // 怒眉（短斜线）
  ctx.strokeStyle = "#1c1204";
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(10.6, -5.4); ctx.lineTo(15, -3.6); ctx.stroke();
  // 触角
  ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(14, -4.4); ctx.quadraticCurveTo(17.6, -8, 20.4, -7.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14.6, -2.8); ctx.quadraticCurveTo(18.6, -4.6, 21, -3.2); ctx.stroke();
}

/* ============================================================ 特效 */

/**
 * 捕捉爆花：星尘粒子（旋转的有机星形/水滴，非小方块）。
 * parts: [{x,y,vx,vy,life,max,r,hue,spin,rot,shape}]
 */
export function drawParticles(ctx, parts) {
  for (const p of parts) {
    const k = p.life / p.max;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = Math.max(0, k);
    const r = p.r * (0.4 + k * 0.6);
    if (p.shape === "star") {
      drawStar(ctx, 0, 0, r, p.hue, "rgba(120,80,10,0.5)");
    } else if (p.shape === "drop") {
      // 水滴形
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.3);
      ctx.bezierCurveTo(r, -r * 0.2, r * 0.8, r * 0.8, 0, r);
      ctx.bezierCurveTo(-r * 0.8, r * 0.8, -r, -r * 0.2, 0, -r * 1.3);
      ctx.closePath();
      radialFill(ctx, 0, -r * 0.3, 0, r * 1.4, [[0, "#ffffff"], [0.55, p.hue], [1, "rgba(255,255,255,0.2)"]]);
      ctx.fill();
    } else {
      // 光点（辉光圆，柔边非硬边矩形）
      radialFill(ctx, 0, 0, 0, r * 2, [[0, "#ffffff"], [0.3, p.hue], [1, "rgba(255,255,255,0)"]]);
      ctx.beginPath(); ctx.arc(0, 0, r * 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

/** 水面涟漪：一组扩散的椭圆环 */
export function drawRipples(ctx, ripples, night) {
  for (const rp of ripples) {
    const k = 1 - rp.life / rp.max;
    const rx = rp.r * (0.3 + k);
    const ry = rx * 0.32;
    ctx.save();
    ctx.globalAlpha = Math.max(0, (1 - k) * 0.6);
    ctx.strokeStyle = night ? "#9cc4ea" : "#eef9ff";
    ctx.lineWidth = 2.2 * (1 - k) + 0.6;
    ctx.beginPath();
    ctx.ellipse(rp.x, rp.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * 命中光环（新手提示/金蝇强调）：呼吸式柔光环 + 旋转虚点环。
 * 由 renderer 调用；halo: {x,y,r,t,strength}
 */
export function drawHalo(ctx, h) {
  const pulse = 0.82 + Math.sin(h.t * 4.2) * 0.18;
  ctx.save();
  ctx.translate(h.x, h.y);

  // 内柔光
  radialFill(ctx, 0, 0, h.r * 0.4, h.r * 1.5 * pulse, [
    [0, "rgba(255,240,170,0)"],
    [0.62, "rgba(255,228,120,0.16)"],
    [0.82, "rgba(255,215,110,0.34)"],
    [1, "rgba(255,215,110,0)"],
  ]);
  ctx.beginPath();
  ctx.arc(0, 0, h.r * 1.5 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // 双层描边环
  ctx.strokeStyle = "rgba(255,232,150,0.85)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, h.r * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,240,0.4)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, h.r * pulse + 6, 0, Math.PI * 2);
  ctx.stroke();

  // 旋转虚点环（设计化光点，非朴素虚线）
  ctx.fillStyle = "rgba(255,240,180,0.95)";
  for (let i = 0; i < 8; i++) {
    const a = h.t * 1.8 + (i / 8) * Math.PI * 2;
    const rr = h.r * pulse + 12;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** 指向箭头（呼吸浮动的小箭头，带羽翎造型） */
export function drawArrowHint(ctx, x, y, t, dir = -1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(dir < 0 ? Math.PI : 0);
  const bob = Math.sin(t * 5) * 6;
  ctx.translate(0, bob);
  // 箭头主体（水滴状箭镞 + 羽尾）
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.bezierCurveTo(9, -6, 8, 4, 0, 10);
  ctx.bezierCurveTo(-8, 4, -9, -6, 0, -16);
  ctx.closePath();
  linearFill(ctx, 0, -16, 0, 10, [
    [0, "#fff3c2"],
    [1, "#f0a83c"],
  ]);
  ctx.fill();
  ctx.strokeStyle = "rgba(120,70,10,0.6)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // 羽尾两条
  ctx.strokeStyle = "rgba(255,243,194,0.9)";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, 18); ctx.stroke();
  ctx.restore();
}
