/**
 * POND FEAST · 池塘盛宴 · 多语言文案表
 * ------------------------------------------------------------------
 * 支持英文（默认）与中文。语言由 config 参数与 URL ?lang= 决定，
 * 游戏内不显示语言切换按钮。新增文案时两个语种都要补齐。
 */

export const LOCALES = {
  en: {
    /* ---------- 通用 ---------- */
    site: "pipygames.com",
    site_slogan: "FREE BROWSER GAMES",
    best: "Best",
    score: "Score",
    time: "Time",
    back: "Back",
    close: "Close",
    ok: "OK",
    on: "On",
    off: "Off",

    /* ---------- 开屏 ---------- */
    splash_health: "Healthy gaming notice: mind your posture, rest your eyes, and take a break every 30 minutes. Play in moderation.",
    splash_tip: "Flies are warming up in the reeds…",
    loading_sub: "POND FEAST · FROG TONGUE FRENZY",
    loading_assets: "Filling the pond",
    loading_pct: "0%",

    /* ---------- 主菜单 ---------- */
    menu_kicker: "PIPY GAMES PRESENTS",
    menu_title: "POND FEAST",
    menu_sub: "FROG TONGUE FRENZY",
    menu_tagline: "One frog. Six lanes. Thirty seconds of pure flicking.",
    menu_play: "Play Now",
    menu_play_sub: "A fresh 30-second feast",
    menu_scoreboard: "Scoreboard",
    menu_scoreboard_sub: "Top 10 tongue legends",
    menu_howto: "How to Play",
    menu_settings: "Settings",
    menu_share: "Share",
    menu_best: "Best",
    menu_feasted: "Flies feasted",
    menu_rounds: "Rounds",
    menu_foot: "Every frog, fly and ripple in Pond Feast is hand-painted original art.",
    menu_keys: "CLICK / TAP · MOVE TO AIM · ESC PAUSE",

    /* ---------- 教学 ---------- */
    howto_title: "How to Play",
    howto_1_title: "Watch the lanes",
    howto_1_body: "Flies buzz in from both sides across six lanes above the pond.",
    howto_2_title: "Flick your tongue",
    howto_2_body: "Move to aim — the frog's eyes follow you. Click or tap and the tongue snaps out to that exact spot.",
    howto_3_title: "Golden treats",
    howto_3_body: "A shimmering gold fly is worth 3 points. It's fast — stay sharp!",
    howto_4_title: "Beware the wasp",
    howto_4_body: "Licking a wasp stuns your tongue for a moment. Let them buzz past.",
    howto_5_title: "Beat the clock",
    howto_5_body: "You have 30 seconds. Catch as many flies as you can and climb the scoreboard.",
    howto_close: "Let's feast",

    /* ---------- 游戏内 HUD ---------- */
    hud_time: "Time",
    hud_score: "Score",
    hud_combo: "Streak",
    hud_pause: "Pause",
    hud_go: "GO!",
    hint_first_fly: "Click a fly — the tongue does the rest",
    hint_go: "GO!",
    hint_gold: "Gold fly! Worth 3 points!",
    hint_wasp: "Ouch! A wasp — tongue numb for a moment",
    hint_time_low: "Hurry! 5 seconds left!",

    /* ---------- 引导（新手分步教学） ---------- */
    tut_skip: "Skip",
    tut_step1_title: "Watch the flies",
    tut_step1_body: "Flies cross six lanes. Move your cursor — the frog watches with you.",
    tut_step2_title: "Tap to flick",
    tut_step2_body: "Click or tap on a fly. The tongue snaps to your finger!",
    tut_step3_title: "Catch the gold one",
    tut_step3_body: "Shimmering gold flies pay triple. Worth the flick.",
    tut_step4_title: "Never lick a wasp",
    tut_step4_body: "Striped wasps sting and stun you. Let them pass!",
    tut_replay_done: "You're ready. Feast well!",
    tut_watch_demo: "DEMO",

    /* ---------- 暂停 ---------- */
    pause_title: "Paused",
    pause_sub: "The flies are holding their breath…",
    pause_resume: "Resume",
    pause_restart: "Restart round",
    pause_quit: "Leave pond",

    /* ---------- 结算 ---------- */
    results_title: "Round Over",
    results_win_title: "Feast Complete!",
    results_score: "Score",
    results_best: "Best",
    results_caught: "Flies caught",
    results_gold: "Gold caught",
    results_accuracy: "Accuracy",
    results_streak: "Best streak",
    results_grade: "Grade",
    results_newbest: "New personal best!",
    results_highs: "Top 10 legends",
    results_tip: "Golden flies pay triple — and wasps are always watching.",
    results_replay: "Play Again",
    results_menu: "Menu",
    results_share: "Share Score",
    results_double: "Double the score (ad)",

    /* ---------- 设置 ---------- */
    settings_title: "Settings",
    set_audio: "Audio",
    set_master: "Master",
    set_sfx: "Sound effects",
    set_music: "Music",
    set_display: "Display",
    set_quality: "Render quality",
    set_quality_auto: "Auto",
    set_quality_high: "High",
    set_quality_balanced: "Balanced",
    set_quality_fast: "Fast",
    set_theme: "Pond time",
    set_theme_day: "Day",
    set_theme_night: "Night",
    set_motion: "Screen shake & effects",
    set_motion_desc: "Turn off for a calmer pond on small screens.",
    set_tutorial: "Replay tutorial",
    set_tutorial_desc: "Watch the flicking lessons again.",
    set_data: "Pond log",
    set_reset: "Clear scores",
    set_reset_ask: "Clear all scores?",
    set_done: "Done",

    /* ---------- 记分牌 ---------- */
    board_title: "Scoreboard",
    board_sub: "Top 10 tongue legends of this pond",
    board_empty: "No legends yet — be the first!",
    board_rank: "Rank",
    board_points: "Score",

    /* ---------- 分享 ---------- */
    share_title: "Share the feast",
    share_sub: "Drop a nickname for your challenge card — totally optional.",
    share_name_ph: "Your nickname (optional)",
    share_platforms: "Share to",
    share_copy: "Copy link",
    share_copied: "Link copied!",
    share_download: "Save card",
    share_native: "More…",
    share_cta: "Play free on pipygames.com",
    share_caption: "{name}I feasted on {score} flies in Pond Feast! Can you out-flick me?",
    share_caption_noname: "I feasted on {score} flies in Pond Feast! Can you out-flick me?",
    share_card_score: "FLIES FEASTED",
    share_card_best: "PERSONAL BEST",

    /* ---------- 域名锁 ---------- */
    domain_title: "This pond is off the map",
    domain_body: "Pond Feast is licensed to run on localhost and pipygames.com. Redirecting you to the official pond in {sec}…",
    domain_now: "Take me there",

    /* ---------- 广告占位 ---------- */
    ad_playing: "Advertisement",

    /* ---------- 致命错误 ---------- */
    fatal_title: "The pond went dark",
    fatal_msg: "Something spooked the frog. Reload to feast again.",
    fatal_reload: "Reload"
  },

  zh: {
    /* ---------- 通用 ---------- */
    site: "pipygames.com",
    site_slogan: "免费网页小游戏",
    best: "最好成绩",
    score: "分数",
    time: "时间",
    back: "返回",
    close: "关闭",
    ok: "好的",
    on: "开",
    off: "关",

    /* ---------- 开屏 ---------- */
    splash_health: "健康游戏忠告：抵制不良游戏，拒绝盗版游戏。注意自我保护，谨防受骗上当。适度游戏益脑，沉迷游戏伤身。合理安排时间，享受健康生活。",
    splash_tip: "苍蝇正在芦苇丛里热身……",
    loading_sub: "池塘盛宴 · 蛙舌快闪",
    loading_assets: "正在灌满池塘",
    loading_pct: "0%",

    /* ---------- 主菜单 ---------- */
    menu_kicker: "PIPY GAMES 出品",
    menu_title: "池塘盛宴",
    menu_sub: "蛙舌快闪",
    menu_tagline: "一只青蛙 · 六条航道 · 三十秒弹舌狂欢。",
    menu_play: "开始游戏",
    menu_play_sub: "再来一场 30 秒盛宴",
    menu_scoreboard: "记分牌",
    menu_scoreboard_sub: "弹舌传说前十名",
    menu_howto: "玩法说明",
    menu_settings: "游戏设置",
    menu_share: "分享",
    menu_best: "最好成绩",
    menu_feasted: "累计吃蝇",
    menu_rounds: "回合数",
    menu_foot: "池塘盛宴中的青蛙、苍蝇与每圈涟漪均为手绘原创美术。",
    menu_keys: "点击/轻触 · 移动瞄准 · ESC 暂停",

    /* ---------- 教学 ---------- */
    howto_title: "玩法说明",
    howto_1_title: "盯住航道",
    howto_1_body: "苍蝇从两侧飞入，掠过池塘上空的六条航道。",
    howto_2_title: "弹舌捕捉",
    howto_2_body: "移动即瞄准——青蛙的眼睛会跟着你转。点击或轻触，舌头瞬间弹到指尖位置。",
    howto_3_title: "金色美味",
    howto_3_body: "闪闪发光的金苍蝇价值 3 分，速度快，手要稳！",
    howto_4_title: "当心黄蜂",
    howto_4_body: "舌头舔到黄蜂会被蜇麻一小会儿，让它们飞过去吧。",
    howto_5_title: "争分夺秒",
    howto_5_body: "限时 30 秒，能吃多少吃多少，冲击记分牌！",
    howto_close: "开吃！",

    /* ---------- 游戏内 HUD ---------- */
    hud_time: "时间",
    hud_score: "分数",
    hud_combo: "连击",
    hud_pause: "暂停",
    hud_go: "开始！",
    hint_first_fly: "点击苍蝇——剩下的交给舌头",
    hint_go: "开始！",
    hint_gold: "金苍蝇！一只值 3 分！",
    hint_wasp: "哎哟！被黄蜂蜇了——舌头麻了一下",
    hint_time_low: "抓紧！还剩 5 秒！",

    /* ---------- 引导（新手分步教学） ---------- */
    tut_skip: "跳过",
    tut_step1_title: "盯住苍蝇",
    tut_step1_body: "苍蝇会掠过六条航道。移动鼠标，青蛙会和你一起看。",
    tut_step2_title: "点击弹舌",
    tut_step2_body: "点击或轻触苍蝇，舌头就会弹到你的指尖！",
    tut_step3_title: "抓住金色那只",
    tut_step3_body: "闪光的金苍蝇值三倍分数，值得一舔。",
    tut_step4_title: "别舔黄蜂",
    tut_step4_body: "条纹黄蜂会蜇人并让你短暂僵直，放它们过去！",
    tut_replay_done: "学会了，去大快朵颐吧！",
    tut_watch_demo: "演示",

    /* ---------- 暂停 ---------- */
    pause_title: "已暂停",
    pause_sub: "苍蝇们正屏住呼吸……",
    pause_resume: "继续游戏",
    pause_restart: "重新开始",
    pause_quit: "离开池塘",

    /* ---------- 结算 ---------- */
    results_title: "回合结束",
    results_win_title: "盛宴完成！",
    results_score: "分数",
    results_best: "最好成绩",
    results_caught: "吃掉苍蝇",
    results_gold: "金苍蝇",
    results_accuracy: "命中率",
    results_streak: "最高连击",
    results_grade: "评级",
    results_newbest: "刷新个人最好成绩！",
    results_highs: "前十传说",
    results_tip: "金苍蝇三倍分——而且黄蜂一直盯着你。",
    results_replay: "再玩一次",
    results_menu: "返回菜单",
    results_share: "分享成绩",
    results_double: "看广告成绩翻倍",

    /* ---------- 设置 ---------- */
    settings_title: "游戏设置",
    set_audio: "音频",
    set_master: "主音量",
    set_sfx: "音效",
    set_music: "音乐",
    set_display: "显示",
    set_quality: "渲染画质",
    set_quality_auto: "自动",
    set_quality_high: "高",
    set_quality_balanced: "均衡",
    set_quality_fast: "流畅",
    set_theme: "池塘时间",
    set_theme_day: "白天",
    set_theme_night: "夜晚",
    set_motion: "震屏与特效",
    set_motion_desc: "小屏幕上可关闭，画面更稳定。",
    set_tutorial: "重看玩法教学",
    set_tutorial_desc: "再学一遍弹舌课程。",
    set_data: "池塘日志",
    set_reset: "清空记分",
    set_reset_ask: "确定清空全部记分？",
    set_done: "完成",

    /* ---------- 记分牌 ---------- */
    board_title: "记分牌",
    board_sub: "本池塘弹舌传说前十名",
    board_empty: "还没有传说——来做第一个吧！",
    board_rank: "名次",
    board_points: "分数",

    /* ---------- 分享 ---------- */
    share_title: "分享盛宴",
    share_sub: "填个昵称生成挑战卡片——可填可不填。",
    share_name_ph: "你的昵称（可选）",
    share_platforms: "分享到",
    share_copy: "复制链接",
    share_copied: "链接已复制！",
    share_download: "保存卡片",
    share_native: "更多…",
    share_cta: "在 pipygames.com 免费游玩",
    share_caption: "{name}我在《池塘盛宴》吃掉了 {score} 只苍蝇！敢来比比弹舌吗？",
    share_caption_noname: "我在《池塘盛宴》吃掉了 {score} 只苍蝇！敢来比比弹舌吗？",
    share_card_score: "吃掉苍蝇",
    share_card_best: "个人最好成绩",

    /* ---------- 域名锁 ---------- */
    domain_title: "这片池塘不在授权地图上",
    domain_body: "《池塘盛宴》仅授权在 localhost 与 pipygames.com 运行，{sec} 秒后将跳转到官方池塘……",
    domain_now: "立即前往",

    /* ---------- 广告占位 ---------- */
    ad_playing: "广告播放中",

    /* ---------- 致命错误 ---------- */
    fatal_title: "池塘一片漆黑",
    fatal_msg: "青蛙被吓到了。重新加载再来一场盛宴吧。",
    fatal_reload: "重新加载"
  }
};
