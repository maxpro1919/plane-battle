// BOSS系统

class Boss {
    constructor(x, y, options = {}) {
        this.x = x;
        this.y = y;
        this.width = options.width || 150;
        this.height = options.height || 100;
        this.health = options.health || 100;
        this.maxHealth = this.health;
        this.speed = options.speed || 1;
        this.damage = options.damage || 2;
        this.points = options.points || 1000;
        this.phase = 1;
        this.phaseHealth = [70, 30]; // 各阶段生命值百分比
        this.attackPattern = 0;
        this.attackTimer = 0;
        this.moveTimer = 0;
        this.moveDirection = 1;
        this.active = true;
        this.color = '#ef4444';
    }

    // 更新BOSS状态
    update(deltaTime, playerX) {
        if (!this.active) return;
        
        // 更新阶段
        this.updatePhase();
        
        // 处理移动
        this.handleMovement(deltaTime);
        
        // 处理攻击
        this.attackTimer += deltaTime;
        if (this.attackTimer >= this.getAttackInterval()) {
            this.attackTimer = 0;
            return this.attack(playerX);
        }
        
        return null;
    }

    // 更新阶段
    updatePhase() {
        const healthPercent = (this.health / this.maxHealth) * 100;
        if (healthPercent <= this.phaseHealth[1] && this.phase === 2) {
            this.phase = 3;
        } else if (healthPercent <= this.phaseHealth[0] && this.phase === 1) {
            this.phase = 2;
        }
    }

    // 处理移动
    handleMovement(deltaTime) {
        this.moveTimer += deltaTime;
        
        // 左右移动
        if (this.moveTimer >= 2000) {
            this.moveDirection *= -1;
            this.moveTimer = 0;
        }
        
        this.x += this.speed * this.moveDirection * (deltaTime / 16.667);
        
        // 限制在屏幕内
        this.x = Math.max(0, Math.min(800 - this.width, this.x));
    }

    // 获取攻击间隔
    getAttackInterval() {
        switch (this.phase) {
            case 1:
                return 2000;
            case 2:
                return 1500;
            case 3:
                return 1000;
            default:
                return 2000;
        }
    }

    // 攻击
    attack(playerX) {
        this.attackPattern = (this.attackPattern + 1) % 3;
        
        switch (this.attackPattern) {
            case 0:
                return this.spreadShot();
            case 1:
                return this.laserShot();
            case 2:
                return this.homingShot(playerX);
            default:
                return this.spreadShot();
        }
    }

    // 扩散射击
    spreadShot() {
        const bullets = [];
        const bulletCount = this.phase * 3;
        const angleStep = Math.PI * 2 / bulletCount;
        
        for (let i = 0; i < bulletCount; i++) {
            const angle = angleStep * i;
            bullets.push({
                x: this.x + this.width / 2 - 2.5,
                y: this.y + this.height,
                damage: this.damage,
                speed: this.speed * 2,
                angle: angle
            });
        }
        
        return bullets;
    }

    // 激光射击
    laserShot() {
        const bullets = [];
        
        // 发射多束激光
        for (let i = -2; i <= 2; i++) {
            bullets.push({
                x: this.x + this.width / 2 + i * 20 - 2.5,
                y: this.y + this.height,
                damage: this.damage * 2,
                speed: this.speed * 3,
                isLaser: true
            });
        }
        
        return bullets;
    }

    // 追踪射击
    homingShot(playerX) {
        const bullets = [];
        const bulletCount = this.phase * 2;
        
        for (let i = 0; i < bulletCount; i++) {
            // 计算向玩家方向的角度
            const angle = Math.atan2(400 - (this.y + this.height), playerX - (this.x + this.width / 2));
            bullets.push({
                x: this.x + this.width / 2 - 2.5,
                y: this.y + this.height,
                damage: this.damage,
                speed: this.speed * 1.5,
                angle: angle,
                isHoming: true
            });
        }
        
        return bullets;
    }

    // 受到伤害
    takeDamage(damage) {
        this.health -= damage;
        if (this.health <= 0) {
            this.active = false;
            return true; // 返回是否被击败
        }
        return false;
    }

    // 绘制BOSS
    draw(ctx) {
        if (!this.active) return;
        
        // 绘制BOSS主体
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // 绘制BOSS细节
        ctx.fillStyle = '#ffffff';
        // 绘制眼睛
        ctx.fillRect(this.x + 30, this.y + 30, 20, 20);
        ctx.fillRect(this.x + this.width - 50, this.y + 30, 20, 20);
        // 绘制武器
        ctx.fillRect(this.x + 10, this.y + this.height - 10, 20, 10);
        ctx.fillRect(this.x + this.width - 30, this.y + this.height - 10, 20, 10);
        
        // 绘制生命值条
        const healthPercent = this.health / this.maxHealth;
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(this.x, this.y - 10, this.width * healthPercent, 5);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(this.x, this.y - 10, this.width, 5);
        
        // 绘制阶段指示器
        ctx.fillStyle = '#a855f7';
        ctx.font = '12px Arial';
        ctx.fillText(`阶段: ${this.phase}`, this.x + 10, this.y - 15);
    }

    // 检查是否激活
    isActive() {
        return this.active;
    }

    // 销毁BOSS
    destroy() {
        this.active = false;
    }

    // 获取BOSS矩形
    getRect() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }
}

// BOSS管理器
class BossManager {
    constructor() {
        this.boss = null;
        this.bossActive = false;
    }

    // 初始化BOSS管理器
    init() {
        this.boss = null;
        this.bossActive = false;
    }

    // 生成BOSS
    spawnBoss() {
        if (!this.bossActive) {
            this.boss = new Boss(325, -150);
            this.bossActive = true;
            return true;
        }
        return false;
    }

    // 更新BOSS
    update(deltaTime, playerX) {
        if (!this.bossActive || !this.boss) return;
        
        const bullets = this.boss.update(deltaTime, playerX);
        
        if (!this.boss.isActive()) {
            this.bossActive = false;
            return { bullets, defeated: true };
        }
        
        return { bullets, defeated: false };
    }

    // 绘制BOSS
    draw(ctx) {
        if (this.bossActive && this.boss) {
            this.boss.draw(ctx);
        }
    }

    // 获取BOSS
    getBoss() {
        return this.boss;
    }

    // 检查BOSS是否激活
    isBossActive() {
        return this.bossActive;
    }

    // 清除BOSS
    clear() {
        this.boss = null;
        this.bossActive = false;
    }
}

// 导出BOSS类和管理器
window.Boss = Boss;
window.BossManager = BossManager;