// 音频管理系统
// 注意：浏览器自动播放策略要求 AudioContext 必须在用户手势后创建/恢复，
// 页面加载时创建的 context 会处于 suspended 且永远无声。
// 因此这里改为懒初始化：首次点击/按键（unlock）时才创建并 resume。

class AudioManager {
    constructor() {
        this.audioContext = null;
        this.sounds = {};
        this.soundEnabled = true;
        this.musicEnabled = true;
        this.soundVolume = 0.5;
        this.musicVolume = 0.3;
        this.musicPlaying = false;
        this.musicTimer = null;
        this.currentNote = 0;
    }

    // 兼容旧调用：不再在页面加载时创建 context
    init() {
        // 等待用户手势 unlock()
    }

    // 在用户手势（点击开始、按键）时调用：创建并恢复音频上下文
    unlock() {
        try {
            if (!this.audioContext) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return;
                this.audioContext = new AC();
                this.loadSounds();
            }
            if (this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }
        } catch (e) {
            console.error('音频系统初始化失败:', e);
        }
    }

    loadSounds() {
        this.sounds = {
            shoot: this.createSound(720, 0.07, 'square', 0.04, 380),
            explosion: this.createSound(220, 0.35, 'sawtooth', 0.12, 40),
            hit: this.createSound(180, 0.2, 'sawtooth', 0.12, 90),
            powerup: this.createSound(660, 0.18, 'sine', 0.1, 990),
            skill: this.createSound(330, 0.4, 'triangle', 0.12, 880),
            gameOver: this.createSound(220, 0.6, 'triangle', 0.12, 55),
            gameStart: this.createSound(440, 0.3, 'triangle', 0.1, 880),
            bossSpawn: this.createSound(110, 0.8, 'sawtooth', 0.14, 55),
            achievement: this.createSound(880, 0.3, 'sine', 0.1, 1320)
        };
    }

    // 合成音效：频率可滑动，增益按音效单独控制
    createSound(frequency, duration, type, gain, freqEnd) {
        return () => {
            if (!this.audioContext || !this.soundEnabled) return;
            if (this.audioContext.state === 'suspended') this.audioContext.resume();

            const t = this.audioContext.currentTime;
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            oscillator.type = type || 'square';
            oscillator.frequency.setValueAtTime(frequency, t);
            if (freqEnd) {
                oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
            }

            const vol = this.soundVolume * (gain || 0.1);
            gainNode.gain.setValueAtTime(vol, t);
            gainNode.gain.exponentialRampToValueAtTime(0.001, t + duration);

            oscillator.start(t);
            oscillator.stop(t + duration);
        };
    }

    playSound(name) {
        if (this.sounds[name]) {
            this.sounds[name]();
        }
    }

    // 背景音乐：单循环，可真正停止
    playMusic() {
        if (!this.musicEnabled) return;
        this.unlock();
        if (!this.audioContext || this.musicPlaying) return;
        this.musicPlaying = true;
        this.currentNote = 0;
        this.playNextNote();
    }

    playNextNote() {
        if (!this.musicPlaying || !this.musicEnabled || !this.audioContext) return;
        const notes = [220, 262, 330, 392, 330, 262, 294, 349];
        const t = this.audioContext.currentTime;
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        oscillator.type = 'sine';
        oscillator.frequency.value = notes[this.currentNote % notes.length];
        gainNode.gain.setValueAtTime(this.musicVolume * 0.06, t);
        gainNode.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
        oscillator.start(t);
        oscillator.stop(t + 0.9);
        this.currentNote++;
        this.musicTimer = setTimeout(() => this.playNextNote(), 950);
    }

    stopMusic() {
        this.musicPlaying = false;
        if (this.musicTimer) {
            clearTimeout(this.musicTimer);
            this.musicTimer = null;
        }
    }

    setSoundEnabled(enabled) {
        this.soundEnabled = enabled;
    }

    setMusicEnabled(enabled) {
        this.musicEnabled = enabled;
        if (!enabled) {
            this.stopMusic();
        }
    }

    setSoundVolume(volume) {
        this.soundVolume = volume;
    }

    setMusicVolume(volume) {
        this.musicVolume = volume;
    }

    suspend() {
        if (this.audioContext && this.audioContext.state === 'running') {
            this.audioContext.suspend();
        }
    }

    resume() {
        this.unlock();
    }
}

// 导出音频管理器
window.AudioManager = new AudioManager();
