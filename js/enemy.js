// 敌人系统

class Enemy {
    constructor(type, x, y, options = {}) {
        this.type = type;
        this.x = x;
        this.y = y;
        this.width = options.width || 42;
        this.height = options.height || 42;
        this.speed = options.speed || 2;
        this.health = options.health || 1;
        this.maxHealth = this.health;
        this.damage = options.damage || 1;
        this.points = options.points || 10;
        this.fireRate = options.fireRate || 3200;
        this.canShoot = options.canShoot !== false;
        // 首次射击随机错开，避免齐射
        this.lastFire = -Math.random() * this.fireRate;
        this.movementPattern = options.movementPattern || 'straight';
        this.hasPowerup = options.hasPowerup || false;
        this.powerupType = options.powerupType || null;
        this.active = true;
        this.escaped = false;   // 逃出屏幕底部（不算击毁）
        this.counted = false;   // 是否已计入击毁/逃逸统计
        this.color = options.color || '#ff6b6b';
        this.hitFlash = 0;      // 受击闪白计时（帧）
        this.age = 0;           // 存活帧数，蛇形走位用
        this.baseX = x;         // 蛇形走位的中心线
        this.sineAmp = options.sineAmp || 70;
        this.sineFreq = options.sineFreq || 0.045;
        // 嘲讽相关
        this.tauntTimer = 0;
        this.tauntInterval = Math.random() * 5000 + 5000; // 5-10秒
        this.currentTaunt = null;
        this.taunts = [
            '你不行的！',
            '太弱了！',
            '放弃吧！',
            '哈哈哈哈！',
            '地球是我们的！',
            '就这？',
            '太慢了！',
            '不堪一击！'
        ];
    }

    // 更新敌人状态
    update(deltaTime, playerX) {
        if (!this.active) return null;
        const frameScale = deltaTime / 16.667; // 60fps 基准帧
        this.age += frameScale;
        if (this.hitFlash > 0) this.hitFlash -= frameScale;

        // 处理移动（速度按像素/帧标定，乘 frameScale 与帧率无关）
        this.handleMovement(playerX, frameScale);

        // 检查是否逃出屏幕底部：标记 escaped，不计入击毁
        if (this.y > 600 + this.height) {
            this.active = false;
            this.escaped = true;
            return null;
        }

        // 处理嘲讽
        this.tauntTimer += deltaTime;
        if (this.tauntTimer >= this.tauntInterval) {
            this.tauntTimer = 0;
            this.tauntInterval = Math.random() * 5000 + 5000;
            this.currentTaunt = this.taunts[Math.floor(Math.random() * this.taunts.length)];
            setTimeout(() => {
                this.currentTaunt = null;
            }, 3000);
        }

        // 处理射击（进入画面后才开火）
        if (this.canShoot && this.y > 0) {
            this.lastFire += deltaTime;
            if (this.lastFire >= this.fireRate) {
                this.lastFire = 0;
                return this.shoot();
            }
        }

        return null;
    }

    // 处理移动
    handleMovement(playerX, frameScale = 1) {
        switch (this.movementPattern) {
            case 'straight':
                this.y += this.speed * frameScale;
                break;
            case 'zigzag':
                // 蛇形：沿中心线正弦摆动
                this.y += this.speed * frameScale;
                this.x = this.baseX + Math.sin(this.age * this.sineFreq) * this.sineAmp;
                break;
            case 'tracking':
                this.y += this.speed * frameScale;
                if (playerX > this.x + this.width / 2) {
                    this.x += this.speed * 0.45 * frameScale;
                } else if (playerX < this.x + this.width / 2) {
                    this.x -= this.speed * 0.45 * frameScale;
                }
                break;
            case 'dive':
                // 俯冲：先慢速入场，到达高度后加速冲向玩家
                if (this.y < 160) {
                    this.y += this.speed * frameScale;
                    this.baseX = this.x;
                } else {
                    this.y += this.speed * 2.4 * frameScale;
                    if (playerX > this.x + this.width / 2) {
                        this.x += this.speed * 0.9 * frameScale;
                    } else if (playerX < this.x + this.width / 2) {
                        this.x -= this.speed * 0.9 * frameScale;
                    }
                }
                break;
        }
        // 限制在画面横向范围内
        this.x = Math.max(0, Math.min(800 - this.width, this.x));
    }

    // 射击
    shoot() {
        return {
            x: this.x + this.width / 2 - 3.5,
            y: this.y + this.height,
            damage: this.damage,
            speed: 4.2
        };
    }

    // 受到伤害
    takeDamage(damage) {
        this.health -= damage;
        this.hitFlash = 4;
        if (this.health <= 0) {
            this.active = false;
            return true; // 返回是否被击败
        }
        return false;
    }

    // 绘制敌人（倒三角战机造型）
    draw(ctx) {
        if (!this.active) return;

        // 绘制嘲讽气泡
        if (this.currentTaunt) {
            ctx.save();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.font = '14px Arial';
            const textWidth = ctx.measureText(this.currentTaunt).width + 20;
            const textHeight = 30;
            ctx.beginPath();
            ctx.roundRect(this.x + this.width / 2 - textWidth / 2, this.y - textHeight - 10, textWidth, textHeight, 10);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(this.x + this.width / 2, this.y - 10);
            ctx.lineTo(this.x + this.width / 2 - 10, this.y - 5);
            ctx.lineTo(this.x + this.width / 2 + 10, this.y - 5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#0a0a1e';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.currentTaunt, this.x + this.width / 2, this.y - textHeight / 2 - 10);
            ctx.restore();
        }

        const cx = this.x + this.width / 2;
        ctx.save();
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 12;
        ctx.fillStyle = this.hitFlash > 0 ? '#ffffff' : this.color;
        ctx.beginPath();
        // 机头朝下
        ctx.moveTo(cx, this.y + this.height);
        ctx.lineTo(this.x, this.y + 6);
        ctx.lineTo(cx - this.width * 0.18, this.y + this.height * 0.35);
        ctx.lineTo(cx + this.width * 0.18, this.y + this.height * 0.35);
        ctx.lineTo(this.x + this.width, this.y + 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // 座舱
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, this.y + this.height * 0.45, 5, 0, Math.PI * 2);
        ctx.fill();

        // 绘制生命值（按最大生命比例）
        if (this.maxHealth > 1) {
            ctx.fillStyle = 'rgba(255,255,255,0.25)';
            ctx.fillRect(this.x, this.y - 8, this.width, 4);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(this.x, this.y - 8, this.width * Math.max(0, this.health) / this.maxHealth, 4);
        }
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

// 敌人管理器：按关卡配置的波次表刷怪，统计击毁/逃逸
class EnemyManager {
    constructor() {
        this.enemies = [];
        this.maxEnemies = 60;
        this.wave = 1;              // 当前波次（1 起）
        this.waves = [10];          // 每波敌机数量
        this.spawnedInWave = 0;
        this.enemiesSpawned = 0;    // 全关已刷出总数（兼容旧字段）
        this.enemiesPerWave = 10;   // 兼容旧字段
        this.spawnInterval = 1300;
        this.lastSpawn = 0;
        this.waveDelay = 0;         // 波次间隔计时
        this.difficulty = 1;
        this.totalToSpawn = 10;
        this.killed = 0;
        this.escaped = 0;
        this.formationCooldown = 0;
    }

    init() {
        this.enemies = [];
        this.wave = 1;
        this.spawnedInWave = 0;
        this.enemiesSpawned = 0;
        this.lastSpawn = 0;
        this.waveDelay = 600; // 开局短暂延迟再刷怪
        this.killed = 0;
        this.escaped = 0;
        this.formationCooldown = 0;
    }

    // 按关卡配置：waves=每波数量数组，spawnInterval=刷怪间隔(ms)，difficulty=强度倍率
    configure(waves, spawnInterval, difficulty) {
        this.waves = waves.slice();
        this.spawnInterval = spawnInterval;
        this.difficulty = difficulty || 1;
        this.totalToSpawn = this.waves.reduce((a, b) => a + b, 0);
        this.enemiesPerWave = this.waves[0];
    }

    update(deltaTime, playerX) {
        this.handleSpawning(deltaTime);

        const bullets = [];
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            const bullet = enemy.update(deltaTime, playerX);
            if (bullet) {
                bullets.push(bullet);
            }
            if (!enemy.isActive()) {
                this.countResolved(enemy);
                this.enemies.splice(i, 1);
            }
        }
        return bullets;
    }

    // 统计一架敌机的结局：逃逸不算击毁
    countResolved(enemy) {
        if (enemy.counted) return;
        enemy.counted = true;
        if (enemy.escaped) {
            this.escaped++;
        } else {
            this.killed++;
        }
    }

    handleSpawning(deltaTime) {
        if (this.waveDelay > 0) {
            this.waveDelay -= deltaTime;
            return;
        }
        if (this.formationCooldown > 0) this.formationCooldown -= deltaTime;

        const waveTarget = this.waves[this.wave - 1] || 0;
        if (this.spawnedInWave < waveTarget) {
            this.lastSpawn += deltaTime;
            if (this.lastSpawn >= this.spawnInterval) {
                this.lastSpawn = 0;
                // 偶尔编队入场：一排蛇形敌机
                const remaining = waveTarget - this.spawnedInWave;
                if (this.wave >= 2 && remaining >= 4 && this.formationCooldown <= 0 && Math.random() < 0.35) {
                    this.spawnFormation(4);
                    this.spawnedInWave += 4;
                    this.enemiesSpawned += 4;
                    this.formationCooldown = 9000;
                } else {
                    this.spawnEnemy();
                    this.spawnedInWave++;
                    this.enemiesSpawned++;
                }
            }
        } else if (this.enemies.length === 0 && this.wave < this.waves.length) {
            // 本波全部解决（击毁或逃逸）→ 进入下一波
            this.wave++;
            this.spawnedInWave = 0;
            this.enemiesPerWave = this.waves[this.wave - 1];
            this.waveDelay = 1800; // 波次间喘息
            this.lastSpawn = 0;
        }
    }

    // 编队入场：一排横向排开的蛇形敌机
    spawnFormation(count) {
        const spacing = 110;
        const startX = 400 - (count - 1) * spacing / 2 - 21;
        for (let i = 0; i < count; i++) {
            const enemy = new Enemy('weaver', startX + i * spacing, -60 - (i % 2) * 30, {
                health: 1,
                speed: 1.9,
                movementPattern: 'zigzag',
                sineAmp: 40,
                color: '#c084fc',
                points: 15,
                canShoot: false
            });
            this.enemies.push(enemy);
        }
    }

    // 生成敌人：类型随波次解锁
    spawnEnemy() {
        if (this.enemies.length >= this.maxEnemies) return;

        const x = 30 + Math.random() * (800 - 100);
        const y = -60;
        const d = this.difficulty;
        const random = Math.random();
        let enemyType, options;

        if (this.wave === 1) {
            // 第1波：直线为主，少量蛇形，不开火或慢开火
            if (random < 0.7) {
                enemyType = 'normal';
                options = { health: 1, speed: 1.8 * d, movementPattern: 'straight', color: '#ff6b6b', fireRate: 4200 };
            } else {
                enemyType = 'weaver';
                options = { health: 1, speed: 1.7 * d, movementPattern: 'zigzag', color: '#c084fc', points: 15, canShoot: false };
            }
        } else if (this.wave === 2) {
            // 第2波：加入俯冲
            if (random < 0.45) {
                enemyType = 'normal';
                options = { health: 1, speed: 2 * d, movementPattern: 'straight', color: '#ff6b6b', fireRate: 3600 };
            } else if (random < 0.75) {
                enemyType = 'weaver';
                options = { health: 2, speed: 1.8 * d, movementPattern: 'zigzag', color: '#c084fc', points: 15, fireRate: 4000 };
            } else {
                enemyType = 'diver';
                options = { health: 1, speed: 2.1 * d, movementPattern: 'dive', color: '#fb923c', points: 20, canShoot: false };
            }
        } else {
            // 第3波起：加入追踪精英
            if (random < 0.35) {
                enemyType = 'normal';
                options = { health: 2, speed: 2.2 * d, movementPattern: 'straight', color: '#ff6b6b', fireRate: 3200 };
            } else if (random < 0.6) {
                enemyType = 'weaver';
                options = { health: 2, speed: 2 * d, movementPattern: 'zigzag', color: '#c084fc', points: 15, fireRate: 3600 };
            } else if (random < 0.85) {
                enemyType = 'diver';
                options = { health: 2, speed: 2.3 * d, movementPattern: 'dive', color: '#fb923c', points: 20, canShoot: false };
            } else {
                enemyType = 'elite';
                options = {
                    health: Math.round(6 * d), speed: 1.6 * d, width: 56, height: 56,
                    points: 50, movementPattern: 'tracking', color: '#f59e0b', fireRate: 2400
                };
            }
        }

        // 随机携带道具（击毁时掉落）
        if (Math.random() < 0.12) {
            options.hasPowerup = true;
            const powerupTypes = ['fireRate', 'damage', 'shield', 'life', 'speed'];
            options.powerupType = powerupTypes[Math.floor(Math.random() * powerupTypes.length)];
        }

        this.enemies.push(new Enemy(enemyType, x, y, options));
    }

    draw(ctx) {
        this.enemies.forEach(enemy => enemy.draw(ctx));
    }

    getEnemies() {
        return this.enemies;
    }

    // 清除所有敌人（技能清屏）：计入击毁
    clear() {
        this.enemies.forEach(enemy => this.countResolved(enemy));
        this.enemies = [];
        // 清屏后本波视为刷完，推进波次/结算
        this.spawnedInWave = this.waves[this.wave - 1] || this.spawnedInWave;
    }

    // 全部波次刷完且场上无敌机
    isWaveComplete() {
        return this.isAllResolved();
    }

    isAllResolved() {
        return this.wave >= this.waves.length &&
            this.spawnedInWave >= (this.waves[this.waves.length - 1] || 0) &&
            this.enemies.length === 0;
    }

    // 击毁率 = 击毁 / 全关总数
    getKillRatio() {
        if (this.totalToSpawn === 0) return 1;
        return this.killed / this.totalToSpawn;
    }

    getWave() {
        return this.wave;
    }

    getTotalWaves() {
        return this.waves.length;
    }

    // BOSS 由关卡流程在波次结束后触发，这里不再自动生成
    spawnBoss() {
        return false;
    }

    // 动态难度：只调强度倍率，不再重置波次计数
    setDifficulty(difficulty) {
        this.difficulty = difficulty;
    }
}

// 导出敌人类和管理器
window.Enemy = Enemy;
window.EnemyManager = EnemyManager;
