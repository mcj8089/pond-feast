/**
 * POND FEAST · 音频模块
 * ------------------------------------------------------------------
 * WebAudio 封装：所有 WAV 在开屏期 fetch + decodeAudioData 预解码，
 * 运行时零延迟播放。三总线：master → (sfx / music)。
 * 循环 BGM 采用双节点交叉淡入淡出，避免接缝爆音。
 */

const AUDIO_BASE = "assets/audio/";

class AudioBus {
  constructor(ctx) {
    this.ctx = ctx;
    this.node = ctx.createGain();     // 子总线入口
    this.node.connect(ctx.destination);
    this._vol = 1;
  }
  get volume() { return this._vol; }
  set volume(v) {
    this._vol = Math.max(0, Math.min(1, v));
    const now = this.ctx.currentTime;
    this.node.gain.cancelScheduledValues(now);
    this.node.gain.setTargetAtTime(this._vol, now, 0.04);
  }
}

export class AudioMgr {
  constructor(manifest) {
    this.manifest = manifest;         // { key: url } — key 即音频名
    this.buffers = new Map();
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.musicKey = null;
    this.musicNodes = [];             // 当前在响的 BGM source
    this._unlocked = false;
  }

  /** 创建 AudioContext（可在 splash 早期创建，但需用户手势后 resume） */
  async init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return; // 极老浏览器：静音降级
    this.ctx = new AC();
    this.master = new AudioBus(this.ctx);
    this.sfxBus = new AudioBus(this.ctx);
    this.musicBus = new AudioBus(this.ctx);
    this.sfxBus.node.connect(this.master.node);
    this.musicBus.node.connect(this.master.node);
  }

  /** 预加载并解码全部音频，onProgress(0~1) 汇报进度 */
  async preload(onProgress) {
    if (!this.ctx) await this.init();
    if (!this.ctx) return;
    const keys = Object.keys(this.manifest);
    let done = 0;
    await Promise.all(
      keys.map(async (key) => {
        try {
          const res = await fetch(AUDIO_BASE + this.manifest[key]);
          const ab = await res.arrayBuffer();
          this.buffers.set(key, await this.ctx.decodeAudioData(ab));
        } catch (e) {
          console.warn("[audio] decode fail:", key, e);
        }
        done += 1;
        onProgress && onProgress(done / keys.length);
      })
    );
  }

  /** 用户首次手势后调用，解锁 iOS/安卓自动播放限制 */
  unlock() {
    if (!this.ctx || this._unlocked) return;
    this._unlocked = true;
    if (this.ctx.state === "suspended") this.ctx.resume();
  }

  /** 播放一次性音效 */
  play(key, { volume = 1, rate = 1 } = {}) {
    const buf = this.buffers.get(key);
    if (!buf || !this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = volume;
    src.connect(g);
    g.connect(this.sfxBus.node);
    src.start();
    src.onended = () => { try { src.disconnect(); } catch (_) {} };
  }

  /**
   * 播放循环 BGM：淡出旧曲、淡入新曲。
   * @param {number} fade 秒
   */
  playMusic(key, { fade = 0.8, volume = 1 } = {}) {
    if (!this.ctx) return;
    if (this.musicKey === key) return;
    this.musicKey = key;
    const now = this.ctx.currentTime;

    // 旧曲淡出
    for (const old of this.musicNodes) {
      try {
        old.gain.gain.cancelScheduledValues(now);
        old.gain.gain.setTargetAtTime(0, now, fade / 3);
        old.src.stop(now + fade + 0.1);
      } catch (_) {}
    }
    this.musicNodes = [];

    const buf = this.buffers.get(key);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    src.connect(g);
    g.connect(this.musicBus.node);
    src.start();
    g.gain.setTargetAtTime(volume, now, fade / 2.4);
    this.musicNodes.push({ src, gain: g });
  }

  stopMusic(fade = 0.5) {
    if (!this.ctx) return;
    this.musicKey = null;
    const now = this.ctx.currentTime;
    for (const n of this.musicNodes) {
      try {
        n.gain.gain.setTargetAtTime(0, now, fade / 3);
        n.src.stop(now + fade + 0.1);
      } catch (_) {}
    }
    this.musicNodes = [];
  }

  /* ---------------- 音量 ---------------- */
  setMaster(v01) { if (this.master) this.master.volume = v01; }
  setSfx(v01) { if (this.sfxBus) this.sfxBus.volume = v01; }
  setMusic(v01) { if (this.musicBus) this.musicBus.volume = v01; }

  /** 广告期间整体静音 / 恢复 */
  duck(on) {
    if (!this.master) return;
    if (on) {
      this._masterBackup = this.master.volume;
      this.master.volume = 0;
    } else {
      this.master.volume = this._masterBackup ?? 1;
    }
  }
}
