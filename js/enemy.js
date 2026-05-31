// 敌人系统

class Enemy {
    constructor(type, x, y, options = {}) {
        this.type = type;
        this.x = x;
        this.y = y;
        this.width = options.width || 40;
        this.height = options.height || 40;
        this.speed = options.speed || 2;
        this.health = options.health || 1;
        this.damage = options.damage || 1;
        this.points = options.points || 10;
        this.fireRate = options.fireRate || 2000;
        this.lastFire = 0;
        this.movementPattern = options.movementPattern || 'straight';
        this.hasPowerup = options.hasPowerup || false;
        this.powerupType = options.powerupType || null;
        this.active = true;
        this.color = options.color || '#ff6b6b';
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
        if (!this.active) return;
        
        // 处理移动
        this.handleMovement(playerX);
        
        // 处理射击
        this.lastFire += deltaTime;
        if (this.lastFire >= this.fireRate) {
            this.lastFire = 0;
            return this.shoot();
        }
        
        // 处理嘲讽
        this.tauntTimer += deltaTime;
        if (this.tauntTimer >= this.tauntInterval) {
            this.tauntTimer = 0;
            this.tauntInterval = Math.random() * 5000 + 5000; // 重置嘲讽间隔
            // 随机选择一个嘲讽
            this.currentTaunt = this.taunts[Math.floor(Math.random() * this.taunts.length)];
            // 3秒后清除嘲讽
            setTimeout(() => {
                this.currentTaunt = null;
            }, 3000);
        }
        
        // 检查是否超出屏幕
        if (this.y > 600 + this.height) {
            this.active = false;
        }
        
        return null;
    }

    // 处理移动
    handleMovement(playerX) {
        switch (this.movementPattern) {
            case 'straight':
                this.y += this.speed;
                break;
            case 'zigzag':
                this.y += this.speed;
                this.x += Math.sin(this.y * 0.01) * 2;
                break;
            case 'tracking':
                this.y += this.speed;
                // 简单追踪玩家
                if (playerX > this.x + this.width / 2) {
                    this.x += this.speed * 0.5;
                } else if (playerX < this.x + this.width / 2) {
                    this.x -= this.speed * 0.5;
                }
                break;
            case 'dive':
                if (this.y < 200) {
                    this.y += this.speed;
                } else {
                    this.y += this.speed * 2;
                    // 向玩家方向俯冲
                    if (playerX > this.x + this.width / 2) {
                        this.x += this.speed;
                    } else if (playerX < this.x + this.width / 2) {
                        this.x -= this.speed;
                    }
                }
                break;
        }
    }

    // 射击
    shoot() {
        return {
            x: this.x + this.width / 2 - 2.5,
            y: this.y + this.height,
            damage: this.damage,
            speed: this.speed * 1.5
        };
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

    // 绘制敌人
    draw(ctx) {
        if (!this.active) return;
        
        // 绘制嘲讽气泡
        if (this.currentTaunt) {
            ctx.save();
            
            // 绘制气泡背景
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            
            // 计算气泡尺寸
            const textWidth = ctx.measureText(this.currentTaunt).width + 20;
            const textHeight = 30;
            
            // 绘制气泡
            ctx.beginPath();
            ctx.roundRect(this.x + this.width / 2 - textWidth / 2, this.y - textHeight - 10, textWidth, textHeight, 10);
            ctx.fill();
            ctx.stroke();
            
            // 绘制气泡尾巴
            ctx.beginPath();
            ctx.moveTo(this.x + this.width / 2, this.y - 10);
            ctx.lineTo(this.x + this.width / 2 - 10, this.y - 5);
            ctx.lineTo(this.x + this.width / 2 + 10, this.y - 5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            
            // 绘制嘲讽文字
            ctx.fillStyle = '#0a0a1e';
            ctx.font = '14px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.currentTaunt, this.x + this.width / 2, this.y - textHeight / 2 - 10);
            
            ctx.restore();
        }
        
        // 绘制敌人主体
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // 绘制敌人细节
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(this.x + 5, this.y + 5, this.width - 10, 5);
        ctx.fillRect(this.x + 5, this.y + this.height - 10, this.width - 10, 5);
        
        // 绘制生命值
        if (this.health > 1) {
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(this.x, this.y - 5, (this.width * this.health) / 3, 3);
        }
    }

    // 检查是否激活
    isActive() {
        return this.active;
    }

    // 销毁敌人
    destroy() {
        this.active = false;
    }

    // 获取敌人矩形
    getRect() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }
}

// 敌人管理器
class EnemyManager {
    constructor() {
        this.enemies = [];
        this.maxEnemies = 50;
        this.wave = 1;
        this.enemiesSpawned = 0;
        this.enemiesPerWave = 10;
        this.spawnInterval = 1000;
        this.lastSpawn = 0;
    }

    // 初始化敌人管理器
    init() {
        this.enemies = [];
        this.wave = 1;
        this.enemiesSpawned = 0;
        this.enemiesPerWave = 10;
        this.spawnInterval = 1000;
        this.lastSpawn = 0;
    }

    // 更新敌人管理器
    update(deltaTime, playerX) {
        // 处理敌人生成
        this.handleSpawning(deltaTime);
        
        // 更新所有敌人
        const bullets = [];
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            const bullet = enemy.update(deltaTime, playerX);
            if (bullet) {
                bullets.push(bullet);
            }
            
            if (!enemy.isActive()) {
                this.enemies.splice(i, 1);
            }
        }
        
        return bullets;
    }

    // 处理敌人生成
    handleSpawning(deltaTime) {
        if (this.enemiesSpawned < this.enemiesPerWave) {
            this.lastSpawn += deltaTime;
            if (this.lastSpawn >= this.spawnInterval) {
                this.lastSpawn = 0;
                this.spawnEnemy();
                this.enemiesSpawned++;
            }
        } else if (this.enemies.length === 0) {
            // 波次完成
            this.wave++;
            this.enemiesSpawned = 0;
            this.enemiesPerWave = Math.floor(this.enemiesPerWave * 1.5);
            this.spawnInterval = Math.max(500, this.spawnInterval - 50);
        }
    }

    // 生成敌人
    spawnEnemy() {
        if (this.enemies.length >= this.maxEnemies) return;
        
        const x = Math.random() * (800 - 60);
        const y = -60;
        
        // 根据波次决定敌人类型
        let enemyType, options;
        const random = Math.random();
        
        if (this.wave < 3) {
            // 早期波次：简单敌人
            enemyType = 'normal';
            options = {
                health: 1,
                speed: 2,
                movementPattern: 'straight'
            };
        } else if (this.wave < 6) {
            // 中期波次：混合敌人
            if (random < 0.7) {
                enemyType = 'normal';
                options = {
                    health: 1,
                    speed: 2.5,
                    movementPattern: Math.random() < 0.5 ? 'straight' : 'zigzag'
                };
            } else {
                enemyType = 'elite';
                options = {
                    health: 3,
                    speed: 2,
                    width: 50,
                    height: 50,
                    points: 30,
                    movementPattern: 'tracking',
                    color: '#f59e0b'
                };
            }
        } else {
            // 后期波次：更多精英敌人
            if (random < 0.5) {
                enemyType = 'normal';
                options = {
                    health: 2,
                    speed: 3,
                    movementPattern: Math.random() < 0.3 ? 'straight' : Math.random() < 0.5 ? 'zigzag' : 'dive'
                };
            } else {
                enemyType = 'elite';
                options = {
                    health: 4,
                    speed: 2.5,
                    width: 50,
                    height: 50,
                    points: 40,
                    movementPattern: 'tracking',
                    color: '#f59e0b'
                };
            }
        }
        
        // 随机生成道具
        if (Math.random() < 0.1) {
            options.hasPowerup = true;
            const powerupTypes = ['speed', 'damage', 'fireRate', 'shield', 'life'];
            options.powerupType = powerupTypes[Math.floor(Math.random() * powerupTypes.length)];
        }
        
        const enemy = new Enemy(enemyType, x, y, options);
        this.enemies.push(enemy);
    }

    // 绘制所有敌人
    draw(ctx) {
        this.enemies.forEach(enemy => enemy.draw(ctx));
    }

    // 获取所有敌人
    getEnemies() {
        return this.enemies;
    }

    // 清除所有敌人
    clear() {
        this.enemies = [];
    }

    // 检查波次是否完成
    isWaveComplete() {
        return this.enemiesSpawned >= this.enemiesPerWave && this.enemies.length === 0;
    }

    // 获取当前波次
    getWave() {
        return this.wave;
    }

    // 生成BOSS
    spawnBoss() {
        if (this.wave % 5 === 0 && this.enemies.length === 0) {
            return true;
        }
        return false;
    }
    
    // 设置难度
    setDifficulty(difficulty) {
        this.difficulty = difficulty;
        // 根据难度调整敌人生成参数
        this.spawnInterval = Math.max(300, 1000 / difficulty);
        this.enemiesPerWave = Math.floor(10 * difficulty);
    }
}

// 导出敌人类和管理器
window.Enemy = Enemy;
window.EnemyManager = EnemyManager;