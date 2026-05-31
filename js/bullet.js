// 子弹系统

class Bullet {
    constructor(x, y, type = 'player', options = {}) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.width = options.width || 5;
        this.height = options.height || 15;
        this.speed = options.speed || 8;
        this.damage = options.damage || 1;
        this.color = options.color || (type === 'player' ? '#38bdf8' : '#ff6b6b');
        this.active = true;
    }

    // 更新子弹位置
    update() {
        if (!this.active) return;
        
        if (this.type === 'player') {
            this.y -= this.speed;
        } else {
            this.y += this.speed;
        }
        
        // 检查是否超出屏幕
        if (this.y < -this.height || this.y > 600 + this.height) {
            this.active = false;
        }
    }

    // 绘制子弹
    draw(ctx) {
        if (!this.active) return;
        
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // 添加子弹发光效果
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 10;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.shadowBlur = 0;
    }

    // 检查是否激活
    isActive() {
        return this.active;
    }

    // 销毁子弹
    destroy() {
        this.active = false;
    }
}

// 子弹管理器
class BulletManager {
    constructor() {
        this.bullets = [];
        this.maxBullets = 100; // 最大子弹数量
    }

    // 添加子弹
    addBullet(x, y, type, options = {}) {
        if (this.bullets.length >= this.maxBullets) {
            // 移除最早的子弹
            this.bullets.shift();
        }
        
        const bullet = new Bullet(x, y, type, options);
        this.bullets.push(bullet);
    }

    // 更新所有子弹
    update() {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            bullet.update();
            
            if (!bullet.isActive()) {
                this.bullets.splice(i, 1);
            }
        }
    }

    // 绘制所有子弹
    draw(ctx) {
        this.bullets.forEach(bullet => bullet.draw(ctx));
    }

    // 获取所有子弹
    getBullets() {
        return this.bullets;
    }

    // 清除所有子弹
    clear() {
        this.bullets = [];
    }

    // 获取玩家子弹
    getPlayerBullets() {
        return this.bullets.filter(bullet => bullet.type === 'player');
    }

    // 获取敌人子弹
    getEnemyBullets() {
        return this.bullets.filter(bullet => bullet.type === 'enemy');
    }
}

// 导出子弹类和管理器
window.Bullet = Bullet;
window.BulletManager = BulletManager;