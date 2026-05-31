// 游戏变量
let canvas;
let ctx;
let player;
let enemies = [];
let bullets = [];
let explosions = [];
let score = 0;
let lives = 3;
let gameInterval;
let gameRunning = false;
let keys = {};
let enemySpawnInterval;
let audioContext;
let shootSound;
let explosionSound;
let hitSound;

// 初始化游戏
function initGame() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    
    // 初始化玩家
    player = {
        x: canvas.width / 2 - 25,
        y: canvas.height - 70,
        width: 50,
        height: 50,
        speed: 5
    };
    
    // 清空敌人和子弹
    enemies = [];
    bullets = [];
    explosions = [];
    score = 0;
    lives = 3;
    
    // 更新UI
    document.getElementById('score').textContent = score;
    document.getElementById('lives').textContent = lives;
    
    // 初始化音频
    initAudio();
    
    // 监听键盘事件
    document.addEventListener('keydown', function(e) {
        keys[e.key] = true;
        // 空格键发射子弹
        if (e.code === 'Space' && gameRunning) {
            shootBullet();
        }
    });
    
    document.addEventListener('keyup', function(e) {
        keys[e.key] = false;
    });
    
    // 控制按钮事件
    document.getElementById('startButton').addEventListener('click', startGame);
    document.getElementById('pauseButton').addEventListener('click', togglePause);
}

// 初始化音频
function initAudio() {
    // 创建音频上下文
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    
    // 创建射击音效
    shootSound = createSound(440, 0.1);
    
    // 创建爆炸音效
    explosionSound = createSound(220, 0.3);
    
    // 创建击中音效
    hitSound = createSound(880, 0.1);
}

// 创建简单的音效
function createSound(frequency, duration) {
    return function() {
        if (!audioContext) return;
        
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = 'square';
        
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
    };
}

// 创建爆炸效果
function createExplosion(x, y) {
    explosions.push({
        x: x,
        y: y,
        size: 0,
        maxSize: 40,
        alpha: 1,
        speed: 2
    });
}

// 更新爆炸效果
function updateExplosions() {
    for (let i = explosions.length - 1; i >= 0; i--) {
        const explosion = explosions[i];
        explosion.size += explosion.speed;
        explosion.alpha -= 0.05;
        
        if (explosion.size > explosion.maxSize) {
            explosions.splice(i, 1);
        }
    }
}

// 绘制爆炸效果
function drawExplosions() {
    for (let explosion of explosions) {
        ctx.save();
        ctx.globalAlpha = explosion.alpha;
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath();
        ctx.arc(explosion.x, explosion.y, explosion.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// 开始游戏
function startGame() {
    if (!gameRunning) {
        gameRunning = true;
        document.getElementById('startButton').disabled = true;
        document.getElementById('pauseButton').disabled = false;
        
        // 开始游戏循环
        gameInterval = setInterval(gameLoop, 16); // 约60fps
        
        // 开始生成敌人
        enemySpawnInterval = setInterval(spawnEnemy, 1000);
    }
}

// 暂停/继续游戏
function togglePause() {
    gameRunning = !gameRunning;
    if (gameRunning) {
        document.getElementById('pauseButton').textContent = '暂停';
        gameInterval = setInterval(gameLoop, 16);
        enemySpawnInterval = setInterval(spawnEnemy, 1000);
    } else {
        document.getElementById('pauseButton').textContent = '继续';
        clearInterval(gameInterval);
        clearInterval(enemySpawnInterval);
    }
}

// 生成敌人
function spawnEnemy() {
    if (!gameRunning) return;
    
    const enemy = {
        x: Math.random() * (canvas.width - 40),
        y: -50,
        width: 40,
        height: 40,
        speed: 2 + Math.random() * 2
    };
    
    enemies.push(enemy);
}

// 发射子弹
function shootBullet() {
    const bullet = {
        x: player.x + player.width / 2 - 2.5,
        y: player.y - 10,
        width: 5,
        height: 15,
        speed: 8
    };
    
    bullets.push(bullet);
    
    // 播放射击音效
    if (shootSound) {
        shootSound();
    }
}

// 游戏循环
function gameLoop() {
    if (!gameRunning) return;
    
    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 绘制背景
    drawBackground();
    
    // 更新和绘制玩家
    updatePlayer();
    drawPlayer();
    
    // 更新和绘制敌人
    updateEnemies();
    drawEnemies();
    
    // 更新和绘制子弹
    updateBullets();
    drawBullets();
    
    // 更新和绘制爆炸效果
    updateExplosions();
    drawExplosions();
    
    // 检测碰撞
    detectCollisions();
    
    // 检查游戏结束
    checkGameOver();
}

// 绘制背景
function drawBackground() {
    // 绘制星空背景
    ctx.fillStyle = '#0f3460';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 随机绘制星星
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 50; i++) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        const size = Math.random() * 2;
        ctx.fillRect(x, y, size, size);
    }
}

// 更新玩家位置
function updatePlayer() {
    if (keys['ArrowLeft'] && player.x > 0) {
        player.x -= player.speed;
    }
    if (keys['ArrowRight'] && player.x < canvas.width - player.width) {
        player.x += player.speed;
    }
}

// 绘制玩家
function drawPlayer() {
    // 绘制飞机主体
    ctx.fillStyle = '#00ffff';
    ctx.beginPath();
    ctx.moveTo(player.x + player.width / 2, player.y);
    ctx.lineTo(player.x, player.y + player.height);
    ctx.lineTo(player.x + player.width, player.y + player.height);
    ctx.closePath();
    ctx.fill();
    
    // 绘制飞机细节
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(player.x + player.width / 2 - 5, player.y + 10, 10, 20);
}

// 更新敌人位置
function updateEnemies() {
    for (let i = enemies.length - 1; i >= 0; i--) {
        enemies[i].y += enemies[i].speed;
        
        // 敌人超出屏幕底部
        if (enemies[i].y > canvas.height) {
            enemies.splice(i, 1);
            // 减少生命
            lives--;
            document.getElementById('lives').textContent = lives;
        }
    }
}

// 绘制敌人
function drawEnemies() {
    for (let enemy of enemies) {
        // 绘制敌人飞机
        ctx.fillStyle = '#ff6b6b';
        ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
        
        // 绘制敌人细节
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(enemy.x + 5, enemy.y + 5, 30, 5);
        ctx.fillRect(enemy.x + 5, enemy.y + 30, 30, 5);
    }
}

// 更新子弹位置
function updateBullets() {
    for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].y -= bullets[i].speed;
        
        // 子弹超出屏幕顶部
        if (bullets[i].y < 0) {
            bullets.splice(i, 1);
        }
    }
}

// 绘制子弹
function drawBullets() {
    for (let bullet of bullets) {
        ctx.fillStyle = '#ffd93d';
        ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
    }
}

// 检测碰撞
function detectCollisions() {
    // 子弹与敌人碰撞
    for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];
        
        for (let j = enemies.length - 1; j >= 0; j--) {
            const enemy = enemies[j];
            
            if (
                bullet.x < enemy.x + enemy.width &&
                bullet.x + bullet.width > enemy.x &&
                bullet.y < enemy.y + enemy.height &&
                bullet.y + bullet.height > enemy.y
            ) {
                // 碰撞发生
                bullets.splice(i, 1);
                
                // 创建爆炸效果
                createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
                
                // 播放爆炸音效
                if (explosionSound) {
                    explosionSound();
                }
                
                enemies.splice(j, 1);
                
                // 增加分数
                score += 10;
                document.getElementById('score').textContent = score;
                
                break;
            }
        }
    }
    
    // 玩家与敌人碰撞
    for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        
        if (
            player.x < enemy.x + enemy.width &&
            player.x + player.width > enemy.x &&
            player.y < enemy.y + enemy.height &&
            player.y + player.height > enemy.y
        ) {
            // 碰撞发生
            
            // 创建爆炸效果
            createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
            
            // 播放击中音效
            if (hitSound) {
                hitSound();
            }
            
            enemies.splice(i, 1);
            
            // 减少生命
            lives--;
            document.getElementById('lives').textContent = lives;
        }
    }
}

// 检查游戏结束
function checkGameOver() {
    if (lives <= 0) {
        gameRunning = false;
        clearInterval(gameInterval);
        clearInterval(enemySpawnInterval);
        
        // 显示游戏结束信息
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = '#ffffff';
        ctx.font = '36px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('游戏结束', canvas.width / 2, canvas.height / 2 - 50);
        ctx.font = '24px Arial';
        ctx.fillText('最终得分: ' + score, canvas.width / 2, canvas.height / 2);
        ctx.font = '18px Arial';
        ctx.fillText('点击开始按钮重新游戏', canvas.width / 2, canvas.height / 2 + 50);
        
        // 重置按钮状态
        document.getElementById('startButton').disabled = false;
        document.getElementById('pauseButton').disabled = true;
        document.getElementById('pauseButton').textContent = '暂停';
    }
}

// 页面加载完成后初始化游戏
window.onload = initGame;