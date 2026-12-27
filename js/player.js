// 玩家系统

class Player {
    constructor(type = 'default') {
        this.x = 400 - 25;
        this.y = 500;
        this.width = 50;
        this.height = 50;
        this.speed = 330; // 像素/秒（与帧率无关）
        this.vx = 0;
        this.vy = 0;
        this.bulletSpeed = 11;
        this.bulletDamage = 1;
        this.fireRate = 130; // 射速（毫秒/发）
        this.lastFire = 0;
        this.lives = 3;
        this.shield = false;
        this.shieldTime = 0;
        this.score = 0;
        this.level = 1;
        this.skillCooldown = 0;
        this.skillMaxCooldown = 5000; // 技能冷却（毫秒）
        this.weaponLevel = 1; // 火力等级 1-5，吃道具提升、受击下降
        this.powerups = {
            speed: 1,
            damage: 1,
            fireRate: 1
        };
        this.keys = {};
        this.mouseTarget = null; // 鼠标/触摸跟随目标 {x, y}（画布坐标，战机中心）
        this.isAutoShoot = true;
        this.type = type; // 战机类型：default, power, speed
        this.image = null;
        this.loadImage();
        // 受击特效与无敌
        this.hitEffect = false;
        this.hitEffectTimer = 0;
        this.hitEffectDuration = 500;
        this.invincibleTimer = 0; // 受击后无敌（毫秒）
    }

    // 加载战机图片
    loadImage() {
        this.image = new Image();
        switch (this.type) {
            case 'default':
                this.image.src = 'assets/images/均衡·天鹰.png';
                break;
            case 'power':
                this.image.src = 'assets/images/爆破·裂空.png';
                break;
            case 'speed':
                this.image.src = 'assets/images/闪电·雷影.png';
                break;
            default:
                this.image.src = 'assets/images/均衡·天鹰.png';
        }
    }

    // 初始化玩家
    init() {
        this.x = 400 - 25;
        this.y = 500;
        this.vx = 0;
        this.vy = 0;
        this.lives = 3;
        this.score = 0;
        this.level = 1;
        this.skillCooldown = 0;
        this.weaponLevel = 1;
        this.mouseTarget = null;
        this.invincibleTimer = 0;
        this.powerups = {
            speed: 1,
            damage: 1,
            fireRate: 1
        };
        this.shield = false;
        this.shieldTime = 0;
        this.loadImage();
    }

    // 更新玩家状态
    update(deltaTime, bulletManager) {
        this.handleMovement(deltaTime);

        if (this.isAutoShoot) {
            this.autoShoot(deltaTime, bulletManager);
        }

        if (this.shield) {
            this.shieldTime -= deltaTime;
            if (this.shieldTime <= 0) {
                this.shield = false;
            }
        }

        if (this.skillCooldown > 0) {
            this.skillCooldown -= deltaTime;
        }

        if (this.invincibleTimer > 0) {
            this.invincibleTimer -= deltaTime;
        }

        if (this.hitEffect) {
            this.hitEffectTimer += deltaTime;
            if (this.hitEffectTimer >= this.hitEffectDuration) {
                this.hitEffect = false;
                this.hitEffectTimer = 0;
            }
        }
    }

    // 处理移动：键盘带加速度平滑；鼠标/触摸目标平滑跟随
    handleMovement(deltaTime) {
        const dt = Math.min(deltaTime, 50) / 1000;
        const maxSpeed = this.speed * this.powerups.speed;
        let ax = 0, ay = 0;
        if (this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) ax -= 1;
        if (this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) ax += 1;
        if (this.keys['ArrowUp'] || this.keys['w'] || this.keys['W']) ay -= 1;
        if (this.keys['ArrowDown'] || this.keys['s'] || this.keys['S']) ay += 1;

        if (ax !== 0 || ay !== 0) {
            // 键盘操作时取消鼠标跟随
            this.mouseTarget = null;
            const len = Math.hypot(ax, ay);
            // 帧率无关的指数平滑：1-exp(-k*dt)，任意帧率下加速曲线一致。
            // k=18：约 0.17s 达到 95% 目标速度，起步跟手又不窜。
            const blend = 1 - Math.exp(-18 * dt);
            this.vx += (ax / len * maxSpeed - this.vx) * blend;
            this.vy += (ay / len * maxSpeed - this.vy) * blend;
            this.x += this.vx * dt;
            this.y += this.vy * dt;
        } else if (this.mouseTarget) {
            // 鼠标跟随：帧率无关指数平滑。k=22 时时间常数约 45ms，
            // 60fps 下每帧靠拢约 31%，跟手且无抖动；旧 dt*16 线性近似
            // 在高刷屏靠拢偏慢、低帧率又过冲，手感随帧率漂移。
            const tx = this.mouseTarget.x - this.width / 2;
            const ty = this.mouseTarget.y - this.height / 2;
            const prevX = this.x, prevY = this.y;
            if (Math.hypot(tx - this.x, ty - this.y) < 0.5) {
                this.x = tx;
                this.y = ty;
            } else {
                const blend = 1 - Math.exp(-22 * dt);
                this.x += (tx - this.x) * blend;
                this.y += (ty - this.y) * blend;
            }
            // 记录实际速度，切回键盘时衔接不顿挫
            if (dt > 0) {
                this.vx = (this.x - prevX) / dt;
                this.vy = (this.y - prevY) / dt;
            }
        } else {
            // 无输入时速度指数衰减（k=14，约 0.2s 停稳）
            const decay = Math.exp(-14 * dt);
            this.vx *= decay;
            this.vy *= decay;
            this.x += this.vx * dt;
            this.y += this.vy * dt;
        }

        // 限制在屏幕内
        this.x = Math.max(0, Math.min(800 - this.width, this.x));
        this.y = Math.max(0, Math.min(600 - this.height, this.y));
    }

    // 设置鼠标/触摸跟随目标（画布坐标）
    setMouseTarget(x, y) {
        this.mouseTarget = { x: x, y: y };
    }

    // 自动射击
    autoShoot(deltaTime, bulletManager) {
        this.lastFire += deltaTime;
        const interval = this.fireRate / this.powerups.fireRate;
        if (this.lastFire >= interval) {
            this.shoot(bulletManager);
            // 保留余量而非清零，射击节奏不随帧率抖动；钳制防卡顿后连发
            this.lastFire = Math.min(this.lastFire - interval, interval);
        }
    }

    // 射击：按火力等级多路弹道
    shoot(bulletManager) {
        if (!bulletManager) return;
        if (window.AudioManager) {
            window.AudioManager.playSound('shoot');
        }
        const cx = this.x + this.width / 2;
        const top = this.y - 8;
        const damage = this.bulletDamage * this.powerups.damage;
        const mk = (dx, vx) => bulletManager.addBullet(cx + dx - 3, top, 'player', {
            damage: damage,
            speed: this.bulletSpeed,
            vx: vx || 0,
            width: 6,
            height: 18,
            color: '#7dd3fc'
        });
        switch (this.weaponLevel) {
            case 1:
                mk(0, 0);
                break;
            case 2:
                mk(-11, 0); mk(11, 0);
                break;
            case 3:
                mk(0, 0); mk(-14, -1.6); mk(14, 1.6);
                break;
            case 4:
                mk(-11, 0); mk(11, 0); mk(-18, -2.2); mk(18, 2.2);
                break;
            default: // 5 级满火力
                mk(0, 0); mk(-13, -1.4); mk(13, 1.4); mk(-20, -2.8); mk(20, 2.8);
                break;
        }
    }

    // 使用技能
    useSkill(game) {
        if (this.skillCooldown <= 0) {
            this.skillCooldown = this.skillMaxCooldown;

            if (window.AudioManager) {
                window.AudioManager.playSound('skill');
            }

            // 清屏技能：清除所有敌人和敌弹（BOSS 不秒杀，只受重创）
            if (game) {
                game.enemyManager.clear();
                if (game.bossManager.isBossActive()) {
                    game.bossManager.getBoss().takeDamage(30);
                }
                const bullets = game.bulletManager.getBullets();
                for (let i = bullets.length - 1; i >= 0; i--) {
                    if (bullets[i].type === 'enemy') {
                        bullets[i].destroy();
                    }
                }
                game.createExplosion(400, 300, 200);
            }

            return true;
        }
        return false;
    }

    // 投降
    surrender() {
        if (window.AudioManager) {
            window.AudioManager.playSound('gameOver');
        }
        return true;
    }

    // 受到伤害：返回是否实际扣血（护盾/无敌时为 false）
    takeDamage(damage) {
        if (this.shield || this.invincibleTimer > 0) {
            return false;
        }

        this.lives -= damage;
        this.hitEffect = true;
        this.hitEffectTimer = 0;
        this.invincibleTimer = 1500; // 1.5 秒无敌闪烁
        if (this.weaponLevel > 1) this.weaponLevel--; // 受击掉火力

        if (window.AudioManager) {
            window.AudioManager.playSound('hit');
        }

        return true;
    }

    // 收集道具
    collectPowerup(powerup) {
        switch (powerup.type) {
            case 'speed':
                this.powerups.speed = Math.min(1.6, this.powerups.speed + 0.15);
                break;
            case 'damage':
                this.powerups.damage += 0.5;
                if (this.weaponLevel < 5) this.weaponLevel++;
                break;
            case 'fireRate':
                this.powerups.fireRate = Math.min(2, this.powerups.fireRate + 0.25);
                if (this.weaponLevel < 5) this.weaponLevel++;
                break;
            case 'shield':
                this.shield = true;
                this.shieldTime = 6000; // 6秒护盾
                break;
            case 'life':
                this.lives += 1;
                break;
            case 'score':
                this.score *= 2;
                break;
        }

        if (window.AudioManager) {
            window.AudioManager.playSound('powerup');
        }
    }

    addScore(points) {
        this.score += points;
    }

    levelUp() {
        this.level += 1;
        this.speed += 12;
        this.bulletDamage += 0.5;
        this.fireRate = Math.max(80, this.fireRate - 8);
    }

    // 绘制玩家
    draw(ctx) {
        // 无敌期间闪烁
        if (this.invincibleTimer > 0 && Math.floor(this.invincibleTimer / 120) % 2 === 0) {
            ctx.save();
            ctx.globalAlpha = 0.35;
            this.drawBody(ctx);
            ctx.restore();
        } else {
            this.drawBody(ctx);
        }

        // 绘制护盾
        if (this.shield) {
            ctx.save();
            ctx.globalAlpha = 0.5;
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 2;
            ctx.shadowColor = '#a855f7';
            ctx.shadowBlur = 20;
            ctx.beginPath();
            ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width / 2 + 10, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
    }

    drawBody(ctx) {
        // 引擎尾焰
        ctx.save();
        const flame = 10 + Math.random() * 10;
        ctx.fillStyle = 'rgba(251, 146, 60, 0.85)';
        ctx.beginPath();
        ctx.moveTo(this.x + this.width / 2 - 6, this.y + this.height);
        ctx.lineTo(this.x + this.width / 2, this.y + this.height + flame);
        ctx.lineTo(this.x + this.width / 2 + 6, this.y + this.height);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        if (this.image && this.image.complete && this.image.naturalWidth > 0) {
            if (this.hitEffect) {
                ctx.save();
                ctx.globalAlpha = 0.85;
                ctx.filter = 'hue-rotate(90deg) saturate(200%) brightness(150%)';
                ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
                ctx.restore();
            } else {
                ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
            }
        } else {
            ctx.fillStyle = this.hitEffect ? '#ef4444' : '#38bdf8';
            ctx.beginPath();
            ctx.moveTo(this.x + this.width / 2, this.y);
            ctx.lineTo(this.x, this.y + this.height);
            ctx.lineTo(this.x + this.width, this.y + this.height);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.fillRect(this.x + this.width / 2 - 5, this.y + 10, 10, 20);
        }
    }

    onKeyDown(key) {
        this.keys[key] = true;
    }

    onKeyUp(key) {
        this.keys[key] = false;
    }

    getRect() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }

    isAlive() {
        return this.lives > 0;
    }

    getSkillCooldownPercent() {
        return Math.max(0, this.skillCooldown / this.skillMaxCooldown);
    }
}

// 导出玩家类
window.Player = Player;
