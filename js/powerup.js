// 道具系统

class Powerup {
    constructor(type, x, y, options = {}) {
        this.type = type;
        this.x = x;
        this.y = y;
        this.width = options.width || 32;
        this.height = options.height || 32;
        this.speed = options.speed || 2.2;
        this.duration = options.duration || 5000;
        this.value = options.value || 1;
        this.active = true;
        this.color = this.getTypeColor();
        this.age = 0;
    }

    getTypeColor() {
        switch (this.type) {
            case 'speed': return '#38bdf8';
            case 'damage': return '#ef4444';
            case 'fireRate': return '#f59e0b';
            case 'shield': return '#a855f7';
            case 'life': return '#22c55e';
            case 'score': return '#8b5cf6';
            default: return '#ffffff';
        }
    }

    getIcon() {
        switch (this.type) {
            case 'speed': return '速';
            case 'damage': return '火';
            case 'fireRate': return '射';
            case 'shield': return '盾';
            case 'life': return '命';
            case 'score': return '分';
            default: return '?';
        }
    }

    update(frameScale = 1) {
        if (!this.active) return;
        this.age += frameScale;
        this.y += this.speed * frameScale;
        if (this.y > 600 + this.height) {
            this.active = false;
        }
    }

    draw(ctx) {
        if (!this.active) return;
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2;
        const pulse = 1 + Math.sin(this.age * 0.15) * 0.12;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(pulse, pulse);
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 18;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(0, 0, this.width / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.getIcon(), 0, 1);
        ctx.restore();
    }

    isActive() {
        return this.active;
    }

    destroy() {
        this.active = false;
    }

    getRect() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }
}

// 道具管理器
class PowerupManager {
    constructor() {
        this.powerups = [];
        this.maxPowerups = 20;
    }

    init() {
        this.powerups = [];
    }

    addPowerup(type, x, y, options = {}) {
        if (this.powerups.length >= this.maxPowerups) return;
        this.powerups.push(new Powerup(type, x, y, options));
    }

    update(frameScale = 1) {
        for (let i = this.powerups.length - 1; i >= 0; i--) {
            const powerup = this.powerups[i];
            powerup.update(frameScale);
            if (!powerup.isActive()) {
                this.powerups.splice(i, 1);
            }
        }
    }

    draw(ctx) {
        this.powerups.forEach(powerup => powerup.draw(ctx));
    }

    getPowerups() {
        return this.powerups;
    }

    clear() {
        this.powerups = [];
    }

    // 随机生成道具：火力类权重更高
    spawnRandomPowerup(x, y) {
        const pool = ['fireRate', 'fireRate', 'damage', 'damage', 'shield', 'life', 'speed'];
        const randomType = pool[Math.floor(Math.random() * pool.length)];
        this.addPowerup(randomType, x, y);
    }
}

// 导出道具类和管理器
window.Powerup = Powerup;
window.PowerupManager = PowerupManager;
