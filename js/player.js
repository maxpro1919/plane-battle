// 玩家系统

class Player {
    constructor(type = 'default') {
        this.x = 400 - 25;
        this.y = 500;
        this.width = 50;
        this.height = 50;
        this.speed = 5;
        this.bulletSpeed = 8;
        this.bulletDamage = 1;
        this.fireRate = 200; // 射速（毫秒）
        this.lastFire = 0;
        this.lives = 3;
        this.shield = false;
        this.shieldTime = 0;
        this.score = 0;
        this.level = 1;
        this.skillCooldown = 0;
        this.skillMaxCooldown = 5000; // 技能冷却（毫秒）
        this.powerups = {
            speed: 1,
            damage: 1,
            fireRate: 1
        };
        this.keys = {};
        this.isAutoShoot = true;
        this.type = type; // 战机类型：default, blaster, lightning
        this.image = null;
        this.loadImage();
        // 特效相关
        this.hitEffect = false;
        this.hitEffectTimer = 0;
        this.hitEffectDuration = 500; // 受击效果持续时间（毫秒）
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
        this.lives = 3;
        this.score = 0;
        this.level = 1;
        this.skillCooldown = 0;
        this.powerups = {
            speed: 1,
            damage: 1,
            fireRate: 1
        };
        this.shield = false;
        this.shieldTime = 0;
        this.loadImage(); // 重新加载图片
    }

    // 更新玩家状态
    update(deltaTime, bulletManager) {
        // 处理移动
        this.handleMovement();
        
        // 处理自动射击
        if (this.isAutoShoot) {
            this.autoShoot(deltaTime, bulletManager);
        }
        
        // 更新护盾
        if (this.shield) {
            this.shieldTime -= deltaTime;
            if (this.shieldTime <= 0) {
                this.shield = false;
            }
        }
        
        // 更新技能冷却
        if (this.skillCooldown > 0) {
            this.skillCooldown -= deltaTime;
        }
        
        // 更新受击特效
        if (this.hitEffect) {
            this.hitEffectTimer += deltaTime;
            if (this.hitEffectTimer >= this.hitEffectDuration) {
                this.hitEffect = false;
                this.hitEffectTimer = 0;
            }
        }
    }

    // 处理移动
    handleMovement() {
        if (this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) {
            this.x -= this.speed * this.powerups.speed;
        }
        if (this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) {
            this.x += this.speed * this.powerups.speed;
        }
        if (this.keys['ArrowUp'] || this.keys['w'] || this.keys['W']) {
            this.y -= this.speed * this.powerups.speed;
        }
        if (this.keys['ArrowDown'] || this.keys['s'] || this.keys['S']) {
            this.y += this.speed * this.powerups.speed;
        }
        
        // 限制在屏幕内
        this.x = Math.max(0, Math.min(800 - this.width, this.x));
        this.y = Math.max(0, Math.min(600 - this.height, this.y));
    }

    // 自动射击
    autoShoot(deltaTime, bulletManager) {
        this.lastFire += deltaTime;
        if (this.lastFire >= this.fireRate / this.powerups.fireRate) {
            this.shoot(bulletManager);
            this.lastFire = 0;
        }
    }

    // 射击
    shoot(bulletManager) {
        const bulletX = this.x + this.width / 2 - 2.5;
        const bulletY = this.y - 10;
        
        // 播放射击音效
        if (window.AudioManager) {
            window.AudioManager.playSound('shoot');
        }
        
        // 直接添加子弹到管理器
        if (bulletManager) {
            bulletManager.addBullet(bulletX, bulletY, 'player', {
                damage: this.bulletDamage * this.powerups.damage,
                speed: this.bulletSpeed
            });
        }
    }

    // 使用技能
    useSkill(game) {
        if (this.skillCooldown <= 0) {
            this.skillCooldown = this.skillMaxCooldown;
            
            // 播放技能音效
            if (window.AudioManager) {
                window.AudioManager.playSound('skill');
            }
            
            // 清屏技能：清除所有敌人和子弹
            if (game) {
                // 清除敌人
                game.enemyManager.clear();
                // 清除BOSS
                game.bossManager.clear();
                // 清除敌人子弹
                const bullets = game.bulletManager.getBullets();
                for (let i = bullets.length - 1; i >= 0; i--) {
                    if (bullets[i].type === 'enemy') {
                        bullets[i].destroy();
                    }
                }
                // 创建爆炸效果
                game.createExplosion(400, 300, 200);
            }
            
            return true;
        }
        return false;
    }

    // 投降技能
    surrender() {
        // 播放游戏结束音效
        if (window.AudioManager) {
            window.AudioManager.playSound('gameOver');
        }
        
        return true;
    }

    // 受到伤害
    takeDamage(damage) {
        if (this.shield) {
            // 护盾吸收伤害
            return false;
        }
        
        this.lives -= damage;
        
        // 触发受击特效
        this.hitEffect = true;
        this.hitEffectTimer = 0;
        
        // 播放击中音效
        if (window.AudioManager) {
            window.AudioManager.playSound('hit');
        }
        
        return true;
    }

    // 收集道具
    collectPowerup(powerup) {
        switch (powerup.type) {
            case 'speed':
                this.powerups.speed += 0.2;
                break;
            case 'damage':
                this.powerups.damage += 0.5;
                break;
            case 'fireRate':
                this.powerups.fireRate += 0.2;
                break;
            case 'shield':
                this.shield = true;
                this.shieldTime = 5000; // 5秒护盾
                break;
            case 'life':
                this.lives += 1;
                break;
            case 'score':
                // 分数加倍效果
                this.score *= 2;
                break;
        }
        
        // 播放道具收集音效
        if (window.AudioManager) {
            window.AudioManager.playSound('powerup');
        }
    }

    // 增加分数
    addScore(points) {
        this.score += points;
    }

    // 升级
    levelUp() {
        this.level += 1;
        // 每升一级提升基础属性
        this.speed += 0.2;
        this.bulletDamage += 0.5;
        this.fireRate -= 10; // 减少射击间隔
    }

    // 绘制玩家
    draw(ctx) {
        // 绘制飞机图片
        if (this.image && this.image.complete) {
            if (this.hitEffect) {
                // 受击时显示红色闪烁效果
                ctx.save();
                ctx.globalAlpha = 0.7;
                ctx.filter = 'hue-rotate(90deg) saturate(200%) brightness(150%)';
                ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
                ctx.restore();
            } else {
                ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
            }
        } else {
            // 绘制备用几何图形
            if (this.hitEffect) {
                ctx.fillStyle = '#ef4444';
            } else {
                ctx.fillStyle = '#38bdf8';
            }
            ctx.beginPath();
            ctx.moveTo(this.x + this.width / 2, this.y);
            ctx.lineTo(this.x, this.y + this.height);
            ctx.lineTo(this.x + this.width, this.y + this.height);
            ctx.closePath();
            ctx.fill();
            
            // 绘制飞机细节
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(this.x + this.width / 2 - 5, this.y + 10, 10, 20);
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

    // 处理键盘按下
    onKeyDown(key) {
        this.keys[key] = true;
        
        // 空格键手动射击
        if (key === ' ' && !this.isAutoShoot) {
            this.shoot();
        }
        
        // Q键使用技能
        if (key === 'q') {
            this.useSkill();
        }
        
        // E键投降
        if (key === 'e') {
            this.surrender();
        }
    }

    // 处理键盘松开
    onKeyUp(key) {
        this.keys[key] = false;
    }

    // 获取玩家矩形
    getRect() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }

    // 检查是否存活
    isAlive() {
        return this.lives > 0;
    }

    // 获取技能冷却百分比
    getSkillCooldownPercent() {
        return Math.max(0, this.skillCooldown / this.skillMaxCooldown);
    }
}

// 导出玩家类
window.Player = Player;