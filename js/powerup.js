// 道具系统

class Powerup {
    constructor(type, x, y, options = {}) {
        this.type = type;
        this.x = x;
        this.y = y;
        this.width = options.width || 30;
        this.height = options.height || 30;
        this.speed = options.speed || 2;
        this.duration = options.duration || 5000; // 效果持续时间（毫秒）
        this.value = options.value || 1;
        this.active = true;
        this.color = this.getTypeColor();
    }

    // 获取道具颜色
    getTypeColor() {
        switch (this.type) {
            case 'speed':
                return '#38bdf8';
            case 'damage':
                return '#ef4444';
            case 'fireRate':
                return '#f59e0b';
            case 'shield':
                return '#a855f7';
            case 'life':
                return '#22c55e';
            case 'score':
                return '#8b5cf6';
            default:
                return '#ffffff';
        }
    }

    // 更新道具状态
    update() {
        if (!this.active) return;
        
        this.y += this.speed;
        
        // 检查是否超出屏幕
        if (this.y > 600 + this.height) {
            this.active = false;
        }
    }

    // 绘制道具
    draw(ctx) {
        if (!this.active) return;
        
        // 绘制道具主体
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // 绘制道具图标
        ctx.fillStyle = '#ffffff';
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        let icon = '';
        switch (this.type) {
            case 'speed':
                icon = 'S';
                break;
            case 'damage':
                icon = 'D';
                break;
            case 'fireRate':
                icon = 'F';
                break;
            case 'shield':
                icon = 'Sh';
                break;
            case 'life':
                icon = 'L';
                break;
            case 'score':
                icon = 'Sc';
                break;
        }
        
        ctx.fillText(icon, this.x + this.width / 2, this.y + this.height / 2);
        
        // 添加道具发光效果
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 15;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.shadowBlur = 0;
    }

    // 检查是否激活
    isActive() {
        return this.active;
    }

    // 销毁道具
    destroy() {
        this.active = false;
    }

    // 获取道具矩形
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

    // 初始化道具管理器
    init() {
        this.powerups = [];
    }

    // 添加道具
    addPowerup(type, x, y, options = {}) {
        if (this.powerups.length >= this.maxPowerups) return;
        
        const powerup = new Powerup(type, x, y, options);
        this.powerups.push(powerup);
    }

    // 更新所有道具
    update() {
        for (let i = this.powerups.length - 1; i >= 0; i--) {
            const powerup = this.powerups[i];
            powerup.update();
            
            if (!powerup.isActive()) {
                this.powerups.splice(i, 1);
            }
        }
    }

    // 绘制所有道具
    draw(ctx) {
        this.powerups.forEach(powerup => powerup.draw(ctx));
    }

    // 获取所有道具
    getPowerups() {
        return this.powerups;
    }

    // 清除所有道具
    clear() {
        this.powerups = [];
    }

    // 随机生成道具
    spawnRandomPowerup(x, y) {
        const powerupTypes = ['speed', 'damage', 'fireRate', 'shield', 'life', 'score'];
        const randomType = powerupTypes[Math.floor(Math.random() * powerupTypes.length)];
        this.addPowerup(randomType, x, y);
    }
}

// 导出道具类和管理器
window.Powerup = Powerup;
window.PowerupManager = PowerupManager;