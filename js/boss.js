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
        this.phase = 1; // 1: 血量>50% 扇形+瞄准；2: <=50% 狂暴 环形+召唤
        this.entered = false; // 是否已入场到位
        this.flashTimer = 0;  // 阶段切换闪光
        this.summonCooldown = 0;
        this.attackPattern = 0;
        this.attackTimer = 0;
        this.moveTimer = 0;
        this.moveDirection = 1;
        this.active = true;
        this.color = '#ef4444';
    }

    // 更新BOSS状态：返回 {bullets, summon, phaseChanged} 或 null
    update(deltaTime, playerX, playerY) {
        if (!this.active) return null;
        if (this.flashTimer > 0) this.flashTimer -= deltaTime;
        if (this.summonCooldown > 0) this.summonCooldown -= deltaTime;

        const phaseChanged = this.updatePhase();
        this.handleMovement(deltaTime);

        let result = null;
        if (this.entered) {
            this.attackTimer += deltaTime;
            if (this.attackTimer >= this.getAttackInterval()) {
                this.attackTimer = 0;
                result = this.attack(playerX, playerY);
            }
        }
        if (phaseChanged) {
            result = result || { bullets: [], summon: 0 };
            result.phaseChanged = true;
            this.flashTimer = 600;
        }
        return result;
    }

    // 阶段：>50% 阶段1，<=50% 阶段2（狂暴）。返回本帧是否切换
    updatePhase() {
        const pct = this.health / this.maxHealth;
        if (pct <= 0.5 && this.phase === 1) {
            this.phase = 2;
            this.attackTimer = 0;
            return true;
        }
        return false;
    }

    // 移动：先从屏外降入到 y=64，再正弦横移巡逻（不压进玩家下区）
    handleMovement(deltaTime) {
        const fs = deltaTime / 16.667;
        if (!this.entered) {
            this.y += 2.2 * fs;
            if (this.y >= 64) { this.y = 64; this.entered = true; }
            return;
        }
        this.moveTimer += deltaTime;
        const cx = 400 - this.width / 2 + Math.sin(this.moveTimer / 1400) * 230;
        this.x += (cx - this.x) * Math.min(1, deltaTime / 300);
        this.x = Math.max(0, Math.min(800 - this.width, this.x));
    }

    getAttackInterval() {
        return this.phase === 1 ? 1650 : 1350;
    }

    // 攻击轮换。弹速：扇形2.6/瞄准3.0/环形2.2（px/帧@60），
    // 下区高270px，玩家有约1s反应+横移空间，压力来自密度而非速度。
    attack(playerX, playerY) {
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height;
        const px = (playerX !== undefined) ? playerX : 400;
        const py = (playerY !== undefined) ? playerY : 520;
        const base = Math.atan2(py - cy, px - cx);
        const mk = (angle, speed) => ({
            x: cx - 5, y: cy - 5,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            damage: this.damage
        });
        const fan = (n, spread, speed) => Array.from({ length: n }, (_, i) =>
            mk(base + (n === 1 ? 0 : -spread / 2 + spread * i / (n - 1)), speed));

        this.attackPattern++;
        if (this.phase === 1) {
            // 扇形5 与 瞄准三连 交替
            if (this.attackPattern % 2 === 1) return { bullets: fan(5, 0.96, 2.6), summon: 0 };
            return { bullets: [mk(base - 0.1, 3.0), mk(base, 3.15), mk(base + 0.1, 3.0)], summon: 0 };
        }
        // 阶段2：扇形7 → 环形14 → 召唤小怪（冷却12s，冷却中改扇形）轮换
        const step = this.attackPattern % 3;
        if (step === 1) return { bullets: fan(7, 1.2, 2.7), summon: 0 };
        if (step === 2) {
            const n = 14, rot = (this.attackPattern % 2) * Math.PI / n;
            return {
                bullets: Array.from({ length: n }, (_, i) => mk(rot + i * Math.PI * 2 / n, 2.2)),
                summon: 0
            };
        }
        if (this.summonCooldown <= 0) {
            this.summonCooldown = 12000;
            return { bullets: fan(3, 0.5, 2.8), summon: 4 };
        }
        return { bullets: fan(7, 1.2, 2.7), summon: 0 };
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
        
        // 绘制BOSS主体（阶段2变紫红，切换瞬间闪白）
        ctx.fillStyle = this.flashTimer > 0 && Math.floor(this.flashTimer / 100) % 2 === 0
            ? '#ffffff' : (this.phase === 2 ? '#c026d3' : this.color);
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
        ctx.fillText(this.phase === 2 ? '狂暴' : '阶段 1', this.x + 10, this.y - 15);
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
    update(deltaTime, playerX, playerY) {
        if (!this.bossActive || !this.boss) return null;

        const result = this.boss.update(deltaTime, playerX, playerY) || {};

        if (!this.boss.isActive()) {
            this.bossActive = false;
            return { bullets: result.bullets || [], summon: 0, phaseChanged: false, defeated: true };
        }

        return {
            bullets: result.bullets || [],
            summon: result.summon || 0,
            phaseChanged: !!result.phaseChanged,
            defeated: false
        };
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