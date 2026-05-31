// 音频管理系统

class AudioManager {
    constructor() {
        this.audioContext = null;
        this.sounds = {};
        this.music = null;
        this.soundEnabled = true;
        this.musicEnabled = true;
        this.soundVolume = 0.5;
        this.musicVolume = 0.3;
    }

    // 初始化音频系统
    init() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.loadSounds();
        } catch (e) {
            console.error('音频系统初始化失败:', e);
        }
    }

    // 加载音效
    loadSounds() {
        // 创建音效
        this.sounds = {
            shoot: this.createSound(440, 0.1),
            explosion: this.createSound(220, 0.3),
            hit: this.createSound(880, 0.1),
            powerup: this.createSound(660, 0.2),
            skill: this.createSound(330, 0.4),
            gameOver: this.createSound(110, 0.5),
            gameStart: this.createSound(550, 0.3)
        };
    }

    // 创建简单的音效
    createSound(frequency, duration) {
        return () => {
            if (!this.audioContext || !this.soundEnabled) return;
            
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator.frequency.value = frequency;
            oscillator.type = 'square';
            
            gainNode.gain.setValueAtTime(this.soundVolume * 0.1, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + duration);
        };
    }

    // 播放音效
    playSound(name) {
        if (this.sounds[name]) {
            this.sounds[name]();
        }
    }

    // 播放背景音乐
    playMusic() {
        if (!this.musicEnabled) return;
        
        // 这里可以加载实际的背景音乐文件
        // 暂时使用简单的合成音
        if (!this.music) {
            this.music = this.createMusic();
        }
        
        this.music();
    }

    // 创建简单的背景音乐
    createMusic() {
        return () => {
            if (!this.audioContext || !this.musicEnabled) return;
            
            const notes = [220, 247, 262, 294, 330, 349, 392, 440];
            let currentNote = 0;
            
            const playNote = () => {
                if (!this.musicEnabled) return;
                
                const oscillator = this.audioContext.createOscillator();
                const gainNode = this.audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(this.audioContext.destination);
                
                oscillator.frequency.value = notes[currentNote];
                oscillator.type = 'sine';
                
                gainNode.gain.setValueAtTime(this.musicVolume * 0.05, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 1);
                
                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + 1);
                
                currentNote = (currentNote + 1) % notes.length;
                setTimeout(playNote, 1000);
            };
            
            playNote();
        };
    }

    // 停止背景音乐
    stopMusic() {
        // 实际项目中需要停止背景音乐
        this.music = null;
    }

    // 设置音效开关
    setSoundEnabled(enabled) {
        this.soundEnabled = enabled;
    }

    // 设置音乐开关
    setMusicEnabled(enabled) {
        this.musicEnabled = enabled;
        if (!enabled) {
            this.stopMusic();
        }
    }

    // 设置音效音量
    setSoundVolume(volume) {
        this.soundVolume = volume;
    }

    // 设置音乐音量
    setMusicVolume(volume) {
        this.musicVolume = volume;
    }

    // 暂停音频
    suspend() {
        if (this.audioContext) {
            this.audioContext.suspend();
        }
    }

    // 恢复音频
    resume() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }
}

// 导出音频管理器
window.AudioManager = new AudioManager();