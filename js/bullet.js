// 子弹系统

class Bullet {
    constructor(x, y, type = 'player', options = {}) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.width = options.width || (type === 'player' ? 6 : 7);
        this.height = options.height || (type === 'player' ? 18 : 14);
        this.speed = options.speed || (type === 'player' ? 11 : 4.2);
        this.vx = options.vx || 0; // 横向速度（散射弹道）
        this.damage = options.damage || 1;
        this.color = options.color || (type === 'player' ? '#7dd3fc' : '#f472b6');
        this.active = true;
    }

    // frameScale = deltaTime/16.667：速度仍按 60fps 像素/帧标定，
    // 实际位移与帧率无关（等价像素/秒 = speed*60）
    update(frameScale = 1) {
        if (!this.active) return;

        if (this.type === 'player') {
            this.y -= this.speed * frameScale;
        } else {
            this.y += this.speed * frameScale;
        }
        this.x += this.vx * frameScale;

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
        ctx.beginPath();
        ctx.roundRect(this.x, this.y, this.width, this.height, 3);
        ctx.fill();
        // 白色弹芯，更醒目
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(this.x + this.width / 2 - 1, this.y + 2, 2, this.height - 4);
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
