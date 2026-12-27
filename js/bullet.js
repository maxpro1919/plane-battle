// 子弹系统

class Bullet {
    constructor(x, y, type = 'player', options = {}) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.width = options.width || (type === 'player' ? 6 : 10);
        this.height = options.height || (type === 'player' ? 18 : 10);
        this.speed = options.speed || (type === 'player' ? 11 : 3.2);
        // 向量速度（像素/帧@60fps）：弹幕需要任意方向。
        // 未显式给 vy 时按旧语义：玩家弹向上、敌弹向下，speed 为速率。
        this.vx = options.vx || 0;
        this.vy = options.vy !== undefined ? options.vy
            : (type === 'player' ? -this.speed : this.speed);
        this.damage = options.damage || 1;
        this.color = options.color || (type === 'player' ? '#7dd3fc' : '#e879f9');
        this.active = true;
    }

    // frameScale = deltaTime/16.667：速度仍按 60fps 像素/帧标定，
    // 实际位移与帧率无关（等价像素/秒 = speed*60）
    update(frameScale = 1) {
        if (!this.active) return;

        this.x += this.vx * frameScale;
        this.y += this.vy * frameScale;

        if (this.y < -this.height || this.y > 600 + this.height || this.x < -20 || this.x > 820) {
            this.active = false;
        }
    }

    draw(ctx) {
        if (!this.active) return;

        ctx.save();
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 12;
        ctx.fillStyle = this.color;
        if (this.type === 'enemy') {
            // 敌弹：品红大圆弹+白芯，弹幕中一眼可读（经典纵版做法）
            ctx.beginPath();
            ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(this.x + this.width / 2, this.y + this.height / 2, 2.2, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.roundRect(this.x, this.y, this.width, this.height, 3);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(this.x + this.width / 2 - 1, this.y + 2, 2, this.height - 4);
        }
        ctx.restore();
    }

    isActive() {
        return this.active;
    }

    destroy() {
        this.active = false;
    }
}

// 子弹管理器
class BulletManager {
    constructor() {
        this.bullets = [];
        this.maxBullets = 240;
    }

    addBullet(x, y, type, options = {}) {
        if (this.bullets.length >= this.maxBullets) {
            this.bullets.shift();
        }
        this.bullets.push(new Bullet(x, y, type, options));
    }

    update(frameScale = 1) {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            bullet.update(frameScale);
            if (!bullet.isActive()) {
                this.bullets.splice(i, 1);
            }
        }
    }

    draw(ctx) {
        this.bullets.forEach(bullet => bullet.draw(ctx));
    }

    getBullets() {
        return this.bullets;
    }

    clear() {
        this.bullets = [];
    }

    getPlayerBullets() {
        return this.bullets.filter(bullet => bullet.type === 'player');
    }

    getEnemyBullets() {
        return this.bullets.filter(bullet => bullet.type === 'enemy');
    }
}

// 导出子弹类和管理器
window.Bullet = Bullet;
window.BulletManager = BulletManager;
