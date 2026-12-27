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
        this.shotPattern = options.shotPattern || 'aimed'; // aimed|fan3|fan5|ring
        this.bulletSpeed = options.bulletSpeed || 3.2; // 像素/帧@60fps，约192px/s可躲
        this.flankDir = options.flankDir || 0; // 两侧包抄入场方向
        this.shotCount = 0;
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
    update(deltaTime, playerX, playerY) {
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
                return this.shoot(playerX, playerY);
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
            case 'flank':
                // 两侧包抄：从侧边斜插向中线，到位后转直线下压
                this.y += this.speed * 0.85 * frameScale;
                if (Math.abs((this.x + this.width / 2) - 400) > 60) {
                    this.x += this.flankDir * this.speed * 1.1 * frameScale;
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
        // 限制在画面横向范围内（包抄入场允许短暂在屏外）
        if (this.movementPattern !== 'flank' || this.y > 40) {
            this.x = Math.max(0, Math.min(800 - this.width, this.x));
        } else {
            this.x = Math.max(-60, Math.min(800 - this.width + 60, this.x));
        }
    }

    // 射击：返回子弹描述数组 {x,y,vx,vy,damage}
    // 弹速标定：玩家移速330px/s、下区高270px。瞄准弹3.2px/帧≈192px/s，
    // 从屏中到玩家约1.2s，足够横移躲开；扇形/环形更慢，靠找缝隙。
    shoot(playerX, playerY) {
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height;
        const px = (playerX !== undefined) ? playerX : 400;
        const py = (playerY !== undefined) ? playerY : 520;
        const base = Math.atan2(py - cy, px - cx); // 朝玩家的方向
        const mk = (angle, speed) => ({
            x: cx - 5, y: cy - 5,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            damage: this.damage
        });
        this.shotCount++;
        switch (this.shotPattern) {
            case 'fan3': {
                const sp = this.bulletSpeed * 0.92;
                return [-0.32, 0, 0.32].map(off => mk(base + off, sp));
            }
            case 'fan5': {
                const sp = this.bulletSpeed * 0.9;
                return [-0.48, -0.24, 0, 0.24, 0.48].map(off => mk(base + off, sp));
            }
            case 'ring': {
                // 精英交替：环形与五扇形轮换，避免单一节奏被站桩破解
                if (this.shotCount % 2 === 0) {
                    const sp = this.bulletSpeed * 0.9;
                    return [-0.48, -0.24, 0, 0.24, 0.48].map(off => mk(base + off, sp));
                }
                // 环形：整圈慢弹，缝隙靠站位；每轮旋转半个步距防站桩
                const n = 10, sp = this.bulletSpeed * 0.72;
                const rot = (this.shotCount % 2) * Math.PI / n;
                return Array.from({ length: n }, (_, i) => mk(rot + i * Math.PI * 2 / n, sp));
            }
            default: // aimed 瞄准弹
                return [mk(base, this.bulletSpeed)];
        }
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
        this.spawnEvents = 0;
        this.formationIndex = 0;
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
        this.spawnEvents = 0;
        this.formationIndex = 0;
    }

    // 按关卡配置：waves=每波数量数组，spawnInterval=刷怪间隔(ms)，difficulty=强度倍率
    configure(waves, spawnInterval, difficulty) {
        this.waves = waves.slice();
        this.spawnInterval = spawnInterval;
        this.difficulty = difficulty || 1;
        this.totalToSpawn = this.waves.reduce((a, b) => a + b, 0);
        this.enemiesPerWave = this.waves[0];
    }

    update(deltaTime, playerX, playerY) {
        this.handleSpawning(deltaTime);

        const bullets = [];
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            const shot = enemy.update(deltaTime, playerX, playerY);
            if (shot) {
                if (Array.isArray(shot)) bullets.push(...shot);
                else bullets.push(shot);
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
                this.spawnEvents++;
                // 编队脚本感：每第3次刷怪事件出一组编队（直线/V字/包抄轮换），
                // 其余散兵填充。第1波也有直线编队但不开火，先教玩家读阵型。
                const remaining = waveTarget - this.spawnedInWave;
                if (remaining >= 5 && this.spawnEvents % 3 === 0 && this.formationCooldown <= 0) {
                    const n = this.spawnFormation(remaining);
                    this.spawnedInWave += n;
                    this.enemiesSpawned += n;
                    this.formationCooldown = 4500;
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

    // 编队入场：直线 / V字 / 两侧包抄轮换，返回实际刷出数量
    spawnFormation(remaining) {
        const kinds = this.wave === 1 ? ['line', 'v'] : ['line', 'v', 'flank'];
        const kind = kinds[this.formationIndex % kinds.length];
        this.formationIndex++;
        const d = this.difficulty;
        const wave = this.wave;
        // 编队成员强度随波次：1波不开火，2波瞄准弹，3波起扇形
        const memberOpts = (extra) => Object.assign({
            health: wave >= 3 ? 2 : 1,
            speed: 1.85 * d,
            canShoot: wave >= 2,
            fireRate: 3800,
            shotPattern: wave >= 3 ? 'fan3' : 'aimed',
            bulletSpeed: 3.0
        }, extra);
        let count = 0;
        if (kind === 'line') {
            // 直线编队：5机横排同速下压，逼玩家选突破口
            count = Math.min(5, remaining);
            const spacing = 130;
            const startX = 400 - (count - 1) * spacing / 2 - 21;
            for (let i = 0; i < count; i++) {
                this.enemies.push(new Enemy('normal', startX + i * spacing, -60,
                    memberOpts({ movementPattern: 'straight', color: '#ff6b6b' })));
            }
        } else if (kind === 'v') {
            // V字编队：领机居中靠前，两翼蛇形跟进
            count = Math.min(5, remaining);
            const offsets = [[0, 0], [-110, -70], [110, -70], [-220, -140], [220, -140]];
            for (let i = 0; i < count; i++) {
                const lead = i === 0;
                this.enemies.push(new Enemy(lead ? 'normal' : 'weaver',
                    400 - 21 + offsets[i][0], -60 + offsets[i][1],
                    memberOpts({
                        movementPattern: lead ? 'straight' : 'zigzag',
                        sineAmp: 36, color: lead ? '#ff6b6b' : '#c084fc',
                        points: lead ? 10 : 15
                    })));
            }
        } else {
            // 两侧包抄：左右各3机从侧边斜插中线，压缩玩家横移空间
            count = Math.min(6, remaining);
            for (let i = 0; i < count; i++) {
                const left = i % 2 === 0;
                const row = Math.floor(i / 2);
                this.enemies.push(new Enemy('flanker',
                    left ? -50 : 800 - 42 + 50, -40 - row * 90,
                    memberOpts({
                        movementPattern: 'flank', flankDir: left ? 1 : -1,
                        color: '#fb923c', points: 20, speed: 2.0 * d
                    })));
            }
        }
        return count;
    }

    // BOSS 召唤小怪：不计入击毁率分母（counted 预置），但场上不清完不结算
    spawnSummon(count) {
        for (let i = 0; i < count; i++) {
            const x = 120 + i * (560 / Math.max(1, count - 1)) - 21;
            const e = new Enemy('normal', x, -60, {
                health: 1, speed: 2.0, movementPattern: 'straight',
                color: '#ff6b6b', fireRate: 3600,
                shotPattern: 'aimed', bulletSpeed: 3.1
            });
            e.counted = true;
            this.enemies.push(e);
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
                options = { health: 1, speed: 1.8 * d, movementPattern: 'straight', color: '#ff6b6b', fireRate: 4600, shotPattern: 'aimed', bulletSpeed: 2.9, canShoot: Math.random() < 0.55 };
            } else {
                enemyType = 'weaver';
                options = { health: 1, speed: 1.7 * d, movementPattern: 'zigzag', color: '#c084fc', points: 15, canShoot: false };
            }
        } else if (this.wave === 2) {
            // 第2波：加入俯冲
            if (random < 0.45) {
                enemyType = 'normal';
                options = { health: 1, speed: 2 * d, movementPattern: 'straight', color: '#ff6b6b', fireRate: 3600, shotPattern: 'aimed', bulletSpeed: 3.1 };
            } else if (random < 0.75) {
                enemyType = 'weaver';
                options = { health: 2, speed: 1.8 * d, movementPattern: 'zigzag', color: '#c084fc', points: 15, fireRate: 4200, shotPattern: 'fan3', bulletSpeed: 3.0 };
            } else {
                enemyType = 'diver';
                options = { health: 1, speed: 2.1 * d, movementPattern: 'dive', color: '#fb923c', points: 20, canShoot: false };
            }
        } else {
            // 第3波起：加入追踪精英
            if (random < 0.35) {
                enemyType = 'normal';
                options = { health: 2, speed: 2.2 * d, movementPattern: 'straight', color: '#ff6b6b', fireRate: 3200, shotPattern: 'aimed', bulletSpeed: 3.3 };
            } else if (random < 0.6) {
                enemyType = 'weaver';
                options = { health: 2, speed: 2 * d, movementPattern: 'zigzag', color: '#c084fc', points: 15, fireRate: 3800, shotPattern: 'fan3', bulletSpeed: 3.1 };
            } else if (random < 0.85) {
                enemyType = 'diver';
                options = { health: 2, speed: 2.3 * d, movementPattern: 'dive', color: '#fb923c', points: 20, canShoot: false };
            } else {
                enemyType = 'elite';
                options = {
                    health: Math.round(6 * d), speed: 1.6 * d, width: 56, height: 56,
                    points: 50, movementPattern: 'tracking', color: '#f59e0b', fireRate: 3000,
                    shotPattern: 'ring', bulletSpeed: 3.2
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
