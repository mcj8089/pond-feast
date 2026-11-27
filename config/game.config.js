/**
 * POND FEAST · 池塘盛宴 · 全局游戏配置
 * ------------------------------------------------------------------
 * 集中管理：渲染参数、回合数值、青蛙/舌头物理、苍蝇波次曲线、
 * 主题配色、引导时机。所有可调数值都只在这一份文件里，改完即生效。
 */

export const GAME_CONFIG = {
  /* ---------------- 基础标识 ---------------- */
  meta: {
    id: "pond-feast",
    title: "Pond Feast",
    subtitle: "Frog Tongue Frenzy",
    titleZh: "池塘盛宴",
    subtitleZh: "蛙舌快闪",
    site: "pipygames.com",
    version: "1.0.0"
  },

  /* ---------------- 渲染参数 ---------------- */
  render: {
    /** 设计分辨率（等比缩放适配任意窗口，内部逻辑坐标固定） */
    designWidth: 1280,
    designHeight: 720,
    /** 最大设备像素比：再高只是浪费 fillrate，>2 无肉眼差别 */
    maxDpr: 2,
    /** 画质档位：high=全特效 balanced=减半萤火/涟漪 fast=静景+减帧阴影 */
    quality: "auto",
    /** 60fps 目标；移动端降配时也保证不低于 30 */
    targetFps: 60
  },

  /* ---------------- 回合数值（与原作 1:1 对齐） ---------------- */
  round: {
    /** 每回合时长（秒），与原作一致 */
    duration: 30,
    /** 每只普通苍蝇得分，与原作一致 */
    flyScore: 1,
    /** 金蜻蜓/金苍蝇额外得分（功能扩展） */
    goldScore: 3,
    /** 历史最高分记录条数（原作记分牌为 10 条） */
    scoreboardSize: 10
  },

  /* ---------------- 青蛙与舌头 ---------------- */
  frog: {
    /** 蛙身锚点（设计坐标系，屏幕底部居中荷叶上） */
    x: 0.5,
    y: 0.86,
    /** 蛙身绘制基准宽度（px @设计分辨率） */
    bodyW: 150,
    /** 舌头最长伸出距离（相对画面对角线） */
    tongueRange: 0.72,
    /** 舌头弹出耗时（秒）——原作 CSS 动画为 0.25s，保持手感一致 */
    tongueOutTime: 0.11,
    /** 舌头收回耗时（秒） */
    tongueBackTime: 0.16,
    /** 舌尖吸附半径（命中判定，px） */
    tipRadius: 30,
    /** 身体压缩弹跳动画时长（秒） */
    hopTime: 0.25,
    /** 被黄蜂蜇后舌头麻木时长（秒） */
    stingStunTime: 1.2
  },

  /* ---------------- 苍蝇波次曲线 ---------------- */
  /* 与原作一致：苍蝇从左右两侧飞入 6 条固定泳道，停留 0.6~1.2s 后离场。
     难度随回合时间平滑上升（spawnInterval 递减），禁止开局即高难。 */
  waves: {
    /** 泳道数量（原作为 6 条） */
    lanes: 6,
    /** 泳道高度区间（画面高度比例，避开顶部 HUD 与底部水面） */
    laneTop: 0.16,
    laneBottom: 0.62,
    /** 单只苍蝇场上停留时间区间（秒），原作 600~1200ms */
    lingerMin: 0.6,
    lingerMax: 1.2,
    /** 苍蝇横穿速度区间（px/秒 @设计分辨率） */
    crossSpeedMin: 120,
    crossSpeedMax: 220,
    /** 出怪间隔（秒）：随时间线性从 start 收紧到 end */
    spawnIntervalStart: 0.9,
    spawnIntervalEnd: 0.45,
    /** 同屏苍蝇上限 */
    maxFlies: 6,
    /** 金苍蝇出现概率（0~1，每只普通位有此概率升级为金蝇） */
    goldChance: 0.09,
    /** 黄蜂出现概率（0~1，夜晚 +0.04，功能扩展） */
    waspChance: 0.08
  },

  /* ---------------- 主题（昼/夜，与原作设置一致） ---------------- */
  themes: {
    day: {
      sky: "#aedef7",
      pond: "#5f96d5",
      grass: "#a7cc67",
      frog: "#9fb761",
      frogDark: "#718644",
      belly: "#f8efdf",
      tongue: "#c8725b",
      ambient: "day"
    },
    night: {
      sky: "#0a1030",
      pond: "#101c46",
      grass: "#12213a",
      frog: "#7f9761",
      frogDark: "#516644",
      belly: "#e8ddc8",
      tongue: "#a8525b",
      ambient: "night"
    }
  },

  /* ---------------- 引导动画时机（新手教学） ---------------- */
  tutorial: {
    /** 首次进入游戏是否自动播放分步教学 */
    autoPlay: true,
    /** 教学步骤：每步含目标元素与气泡文案（文案在 locales.js） */
    steps: ["watch", "tap", "gold", "avoid"],
    /** 战斗中闲置多少秒后出现指向高亮提示（秒） */
    idleHintAfter: 2.2,
    /** 首只苍蝇呼吸高亮光环持续时间（秒） */
    haloTime: 3.5
  },

  /* ---------------- 相机/画面效果 ---------------- */
  camera: {
    /** 命中时的屏幕微震幅度（px），0 关闭 */
    shake: 5,
    /** 被黄蜂蜇时更大震动 */
    stingShake: 12,
    /** 震动衰减（每秒） */
    shakeDecay: 9
  },

  /* ---------------- 环境音（青蛙鸣叫） ---------------- */
  ambient: {
    /** 两次随机蛙叫的间隔区间（秒），回合进行中触发 */
    croakMin: 5,
    croakMax: 11,
    /** 蛙叫基础音量（实际播放时再上下浮动 ±20%） */
    croakVolume: 0.55,
    /** 播放速率随机区间：音调略有差异，避免同一声循环感 */
    rateMin: 0.85,
    rateMax: 1.2
  },

  /* ---------------- 音频键位表 ---------------- */
  audio: {
    bgm: {
      menu: "menu_theme",
      day: "pond_day",
      night: "pond_night"
    },
    sfx: {
      tongue: "tongue_whip",
      catch: "catch_fly",
      gold: "catch_gold",
      sting: "wasp_sting",
      tick: "count_tick",
      timeup: "time_up",
      high: "new_high",
      click: "ui_click",
      hover: "ui_hover",
      back: "ui_back",
      open: "ui_open",
      share: "share_pop",
      croak: "frog_croak",
      splash: "pond_ambient"
    }
  }
};

/* 便捷导出：常被单独引用的子配置 */
export const ROUND = GAME_CONFIG.round;
export const WAVES = GAME_CONFIG.waves;
export const FROG = GAME_CONFIG.frog;
