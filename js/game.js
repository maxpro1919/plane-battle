// 游戏主逻辑

class Game {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.player = null;
        this.bulletManager = null;
        this.enemyManager = null;
        this.bossManager = null;
        this.powerupManager = null;
        this.animationId = null;
        this.lastTime = 0;
        this.isRunning = false;
        this.isPaused = false;
        this.gameState = 'menu'; // menu, playing, paused, gameOver, victory
        this.explosions = [];
        this.particles = [];
        this.score = 0;
        this.combo = 0;
        this.comboTimer = 0;
        this.floatingTexts = [];
        this.damageFlash = 0;
        this.waveBanner = null;
        this.lastWaveSeen = 0;
        this.bossSpawned = false;
        this.initStars();
        this.highScore = 0;
        this.gameTime = 0;
        this.selectedCharacter = 'default';
        this.selectedLevel = 1;
        this.maxLevel = 5;
        this.settings = {
            sound: true,
            music: true,
            difficulty: 'normal'
        };
        // 关卡配置：waves=每波敌机数，spawnInterval=刷怪间隔(ms)
        // 胜利条件：打完所有波次（BOSS关还需击败BOSS）且击毁率>=60%
        this.levels = [
            { level: 1, name: '入门训练', waves: [14, 16, 18], spawnInterval: 1500, boss: false, difficulty: 1 },
            { level: 2, name: '外星入侵', waves: [14, 16, 18, 20], spawnInterval: 1350, boss: false, difficulty: 1.15 },
            { level: 3, name: 'BOSS挑战', waves: [14, 16, 18], spawnInterval: 1300, boss: true, difficulty: 1.3 },
            { level: 4, name: '星际战争', waves: [16, 18, 20, 22], spawnInterval: 1200, boss: false, difficulty: 1.45 },
            { level: 5, name: '最终决战', waves: [16, 18, 20, 22], spawnInterval: 1150, boss: true, difficulty: 1.6 }
        ];
        this.winKillRatio = 0.6;
        this.bossPhase = 'none'; // none | pending（波次后刷BOSS）| active | defeated
        // 打击感状态
        this.combo = 0;
        this.comboTimer = 0;
        this.floatingTexts = [];
        this.damageFlash = 0;
        this.waveBanner = null;
        this.lastWaveSeen = 0;
        this.stars = [];

        // 动态难度系统
        this.difficultyLevel = 1;
        this.scoreThresholds = [
            { score: 0, difficulty: 1, bgm: 'easy' },
            { score: 1000, difficulty: 1.3, bgm: 'normal' },
            { score: 3000, difficulty: 1.6, bgm: 'hard' },
            { score: 5000, difficulty: 2, bgm: 'extreme' },
            { score: 8000, difficulty: 2.5, bgm: 'final' }
        ];
        this.currentBgm = 'easy';
        this.bossSpawned = false;
        this.bossCgActive = false;
        this.bossCgTimer = 0;
        
        // 双人游戏模式
        this.isTwoPlayer = false;
        this.player2 = null;
        this.gameMode = 'coop'; // coop: 合作模式, vs: 对抗模式
        this.player2Score = 0;
        this.player2Lives = 3;
        
        // 成就系统
        this.achievements = {
            // 得分类成就
            'first_blood': { id: 'first_blood', name: '第一滴血', description: '首次击败敌人', unlocked: false, icon: '🏆', points: 10 },
            'score_1000': { id: 'score_1000', name: '千分达人', description: '单局游戏达到1000分', unlocked: false, icon: '🏅', points: 20 },
            'score_5000': { id: 'score_5000', name: '万分高手', description: '单局游戏达到5000分', unlocked: false, icon: '💎', points: 50 },
            'score_10000': { id: 'score_10000', name: '传奇大师', description: '单局游戏达到10000分', unlocked: false, icon: '👑', points: 100 },
            
            // 战斗类成就
            'enemy_killer': { id: 'enemy_killer', name: '敌人克星', description: '击败100个敌人', unlocked: false, icon: '⚔️', points: 30 },
            'boss_killer': { id: 'boss_killer', name: 'BOSS猎人', description: '击败5个BOSS', unlocked: false, icon: '🐉', points: 60 },
            'survivor': { id: 'survivor', name: '生存大师', description: '单局游戏存活超过10分钟', unlocked: false, icon: '🛡️', points: 40 },
            
            // 探索类成就
            'powerup_collector': { id: 'powerup_collector', name: '道具收藏家', description: '收集50个道具', unlocked: false, icon: '🎁', points: 25 },
            'skill_master': { id: 'skill_master', name: '技能大师', description: '使用技能100次', unlocked: false, icon: '✨', points: 35 },
            
            // 特殊操作类成就
            'perfect_run': { id: 'perfect_run', name: '完美通关', description: '无伤通过一关', unlocked: false, icon: '🌟', points: 70 },
            'two_player_winner': { id: 'two_player_winner', name: '双人冠军', description: '在双人对抗模式中获胜', unlocked: false, icon: '🏆', points: 80 }
        };
        this.unlockedAchievements = [];
        this.achievementPoints = 0;
        this.achievementNotifications = [];
    }

    // 初始化游戏
    init() {
        // 获取画布和上下文
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // 初始化音频系统
        if (window.AudioManager) {
            window.AudioManager.init();
        }
        
        // 初始化玩家
        this.player = new Player(this.selectedCharacter);
        
        // 初始化第二个玩家
        this.player2 = new Player('default');
        
        // 初始化子弹管理器
        this.bulletManager = new BulletManager();
        
        // 初始化敌人管理器
        this.enemyManager = new EnemyManager();
        
        // 初始化BOSS管理器
        this.bossManager = new BossManager();
        
        // 初始化道具管理器
        this.powerupManager = new PowerupManager();
        
        // 加载最高分
        this.loadHighScore();
        
        // 加载成就
        this.loadAchievements();
        
        // 绑定事件
        this.bindEvents();
        
        // 显示主菜单
        this.showMenu('main-menu');
    }

    // 绑定事件
    bindEvents() {
        // 首次用户手势解锁音频（浏览器自动播放策略）
        const unlockAudio = () => { if (window.AudioManager) window.AudioManager.unlock(); };
        document.addEventListener('pointerdown', unlockAudio);
        document.addEventListener('keydown', unlockAudio);

        // 鼠标/触摸拖动控制玩家1（坐标换算到画布内部坐标）
        const canvasPos = (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const src = e.touches ? e.touches[0] : e;
            return {
                x: (src.clientX - rect.left) * (this.canvas.width / rect.width),
                y: (src.clientY - rect.top) * (this.canvas.height / rect.height)
            };
        };
        // 相对拖动：按下后拖动，战机按指针位移1.2倍移动（见 Player.dragTo），
        // 不再绝对跟随到鼠标位置。Pointer Events 统一鼠标/触摸。
        this.dragging = false;
        this.canvas.addEventListener('pointerdown', (e) => {
            if (this.gameState !== 'playing') return;
            const pos = canvasPos(e);
            this.dragging = true;
            this.player.startDrag(pos.x, pos.y);
            if (this.canvas.setPointerCapture) {
                try { this.canvas.setPointerCapture(e.pointerId); } catch (err) {}
            }
        });
        this.canvas.addEventListener('pointermove', (e) => {
            if (this.gameState !== 'playing' || !this.dragging) return;
            const pos = canvasPos(e);
            this.player.dragTo(pos.x, pos.y);
        });
        const endDrag = () => {
            this.dragging = false;
            this.player.endDrag();
        };
        this.canvas.addEventListener('pointerup', endDrag);
        this.canvas.addEventListener('pointercancel', endDrag);
        this.canvas.addEventListener('touchmove', (e) => {
            if (this.gameState === 'playing') e.preventDefault();
        }, { passive: false });

        // 键盘事件
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));
        
        // 开始游戏按钮
        document.getElementById('start-game').addEventListener('click', () => {
            this.isTwoPlayer = false;
            this.showMenu('character-select');
        });
        
        // 双人游戏按钮
        document.getElementById('two-player-game').addEventListener('click', () => this.showMenu('two-player-mode'));
        
        // 双人游戏模式选择
        document.getElementById('back-from-two-player').addEventListener('click', () => this.showMenu('main-menu'));
        document.getElementById('start-two-player').addEventListener('click', () => {
            this.isTwoPlayer = true;
            this.showMenu('character-select');
        });
        
        // 双人游戏模式选择项
        const modeItems = document.querySelectorAll('.mode-item');
        modeItems.forEach(item => {
            item.addEventListener('click', () => {
                // 移除其他模式的选中状态
                modeItems.forEach(i => i.classList.remove('selected'));
                // 添加当前模式的选中状态
                item.classList.add('selected');
                // 保存选中的模式
                this.gameMode = item.dataset.mode;
            });
        });
        
        // 暂停游戏按钮
        document.getElementById('pause-game').addEventListener('click', () => this.pauseGame());
        
        // 投降按钮
        document.getElementById('surrender').addEventListener('click', () => this.surrender());
        
        // 继续游戏按钮
        document.getElementById('resume-game').addEventListener('click', () => this.resumeGame());
        
        // 重新开始按钮
        document.getElementById('restart-game').addEventListener('click', () => this.restartGame());
        
        // 返回主菜单按钮
        document.getElementById('back-to-menu').addEventListener('click', () => this.backToMenu());
        
        // 再玩一次按钮
        document.getElementById('play-again').addEventListener('click', () => this.startGame());
        
        // 返回主菜单按钮（游戏结束）
        document.getElementById('back-to-main').addEventListener('click', () => this.backToMenu());
        
        // 设置按钮
        document.getElementById('settings').addEventListener('click', () => this.showMenu('settings-menu'));
        
        // 排行榜按钮
        document.getElementById('leaderboard').addEventListener('click', () => this.showLeaderboard());
        
        // 成就展馆按钮
        const achievementButton = document.createElement('button');
        achievementButton.id = 'achievements';
        achievementButton.textContent = '成就展馆';
        achievementButton.addEventListener('click', () => this.showAchievementGallery());
        document.querySelector('#main-menu .menu-buttons').appendChild(achievementButton);
        
        // 返回按钮（设置）
        document.getElementById('back-from-settings').addEventListener('click', () => this.showMenu('main-menu'));
        
        // 返回按钮（排行榜）
        document.getElementById('back-from-leaderboard').addEventListener('click', () => this.showMenu('main-menu'));
        
        // 返回按钮（成就展馆）
        document.getElementById('back-from-achievement').addEventListener('click', () => this.showMenu('main-menu'));
        
        // 保存设置按钮
        document.getElementById('save-settings').addEventListener('click', () => this.saveSettings());
        
        // 角色选择相关按钮
        document.getElementById('back-from-character').addEventListener('click', () => this.showMenu('main-menu'));
        document.getElementById('next-to-level').addEventListener('click', () => this.showMenu('level-select'));
        
        // 关卡选择相关按钮
        document.getElementById('back-from-level').addEventListener('click', () => this.showMenu('character-select'));
        document.getElementById('start-level').addEventListener('click', () => this.startGame());
        
        // 胜利界面相关按钮
        document.getElementById('next-level').addEventListener('click', () => this.nextLevel());
        document.getElementById('restart-level').addEventListener('click', () => this.restartGame());
        document.getElementById('back-to-main-victory').addEventListener('click', () => this.backToMenu());
        
        // 角色选择
        const characterItems = document.querySelectorAll('.character-item');
        characterItems.forEach(item => {
            item.addEventListener('click', () => {
                // 移除其他角色的选中状态
                characterItems.forEach(i => i.classList.remove('selected'));
                // 添加当前角色的选中状态
                item.classList.add('selected');
                // 保存选中的角色
                this.selectedCharacter = item.dataset.character;
            });
        });
        
        // 关卡选择
        const levelItems = document.querySelectorAll('.level-item');
        levelItems.forEach(item => {
            item.addEventListener('click', () => {
                // 移除其他关卡的选中状态
                levelItems.forEach(i => i.classList.remove('selected'));
                // 添加当前关卡的选中状态
                item.classList.add('selected');
                // 保存选中的关卡
                this.selectedLevel = parseInt(item.dataset.level);
            });
        });
    }

    // 处理键盘按下
    handleKeyDown(e) {
        if (this.gameState === 'playing') {
            // 玩家1控制（WASD键）
            if (['w', 'a', 's', 'd', 'W', 'A', 'S', 'D', 'q', 'Q', 'e', 'E'].includes(e.key)) {
                this.player.onKeyDown(e.key);
                
                // Q键使用技能（玩家1）
                if (e.key === 'q' || e.key === 'Q') {
                    this.player.useSkill(this);
                }
                
                // E键投降（玩家1）
                if (e.key === 'e' || e.key === 'E') {
                    this.surrender();
                }
            }
            
            // 单人模式方向键也可控制玩家1
            if (!this.isTwoPlayer && ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(e.key)) {
                e.preventDefault();
                this.player.onKeyDown(e.key);
            }

            // 玩家2控制（方向键）
            if (this.isTwoPlayer && ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'p', 'P', 'o', 'O'].includes(e.key)) {
                this.player2.onKeyDown(e.key);
                
                // P键使用技能（玩家2）
                if (e.key === 'p' || e.key === 'P') {
                    this.player2.useSkill(this);
                }
                
                // O键投降（玩家2）
                if (e.key === 'o' || e.key === 'O') {
                    this.surrender();
                }
            }
            
            // 空格键暂停
            if (e.code === 'Space') {
                e.preventDefault();
                this.pauseGame();
            }
        }
    }
    
    // 处理键盘松开
    handleKeyUp(e) {
        if (this.gameState === 'playing') {
            // 玩家1控制（WASD键）
            if (['w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(e.key)) {
                this.player.onKeyUp(e.key);
            }
            if (!this.isTwoPlayer && ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(e.key)) {
                this.player.onKeyUp(e.key);
            }
            
            // 玩家2控制（方向键）
            if (this.isTwoPlayer && ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(e.key)) {
                this.player2.onKeyUp(e.key);
            }
        }
    }

    // 开始游戏
    startGame() {
        // 初始化游戏状态
        this.gameState = 'playing';
        this.isRunning = true;
        this.isPaused = false;
        this.gameTime = 0;
        
        // 重置游戏对象
        this.player.init();
        
        // 初始化第二个玩家
        if (this.isTwoPlayer) {
            this.player2.init();
            this.player2.x = 200 - 25; // 玩家2初始位置在左侧
            this.player2Lives = 3;
            this.player2Score = 0;
        }
        
        // 根据选中的角色设置玩家属性
        this.setupCharacter();
        
        this.bulletManager.clear();
        this.enemyManager.init();
        this.bossManager.init();
        this.powerupManager.init();
        this.explosions = [];
        this.particles = [];
        this.score = 0;
        
        // 根据选中的关卡设置游戏难度
        this.setupLevel();
        
        // 更新UI
        this.updateUI();
        
        // 显示游戏界面
        this.showMenu('game-play');
        
        // 播放游戏开始音效（点击手势内解锁音频）
        if (window.AudioManager) {
            window.AudioManager.unlock();
            try {
                window.AudioManager.playSound('gameStart');
                window.AudioManager.playMusic();
            } catch (error) {
                console.error('音频播放错误:', error);
            }
        }
        
        // 开始游戏循环
        this.lastTime = performance.now();
        this.gameLoop();
    }

    // 设置角色属性
    setupCharacter() {
        // 更新玩家类型
        this.player.type = this.selectedCharacter;
        // 重新加载对应类型的图片
        this.player.loadImage();
        
        switch (this.selectedCharacter) {
            case 'speed':
                this.player.speed = 410;
                this.player.bulletDamage = 1;
                this.player.fireRate = 105;
                break;
            case 'power':
                this.player.speed = 290;
                this.player.bulletDamage = 2;
                this.player.fireRate = 160;
                break;
            default: // default
                this.player.speed = 340;
                this.player.bulletDamage = 1;
                this.player.fireRate = 130;
                break;
        }
    }

    // 设置关卡
    setupLevel() {
        const level = this.levels[this.selectedLevel - 1];
        if (level) {
            this.enemyManager.configure(level.waves, level.spawnInterval, level.difficulty);
            this.bossPhase = level.boss ? 'pending' : 'none';
        }
    }

    // 初始化滚动星空
    initStars() {
        // 三层视差星空：远层慢而暗、近层快而亮带拖尾，营造纵版速度感。
        // 近层 3.4px/帧≈204px/s，接近敌机下压速度，背景与玩法同频。
        this.stars = [];
        const layers = [
            { count: 70, speed: 0.45, size: 1.2, alpha: 0.35 },
            { count: 45, speed: 1.5, size: 2, alpha: 0.6 },
            { count: 22, speed: 3.4, size: 2.6, alpha: 0.95 }
        ];
        layers.forEach(layer => {
            for (let i = 0; i < layer.count; i++) {
                this.stars.push({
                    x: Math.random() * 800,
                    y: Math.random() * 600,
                    size: layer.size * (0.7 + Math.random() * 0.6),
                    speed: layer.speed * (0.85 + Math.random() * 0.3),
                    alpha: layer.alpha
                });
            }
        });
    }

    // 进入下一关
    nextLevel() {
        if (this.selectedLevel < this.maxLevel) {
            this.selectedLevel++;
            this.startGame();
        } else {
            // 所有关卡完成，返回主菜单
            this.backToMenu();
        }
    }

    // 游戏循环
    gameLoop(currentTime = performance.now()) {
        if (!this.isRunning) return;

        // rAF 时间戳驱动；dt 钳制在 [0, 34]ms（约 2 帧），
        // 卡顿/切后台回来不瞬移，30fps 设备仍按真实时间推进
        const deltaTime = Math.max(0, Math.min(currentTime - this.lastTime, 34));
        this.lastTime = currentTime;
        this.frameScale = deltaTime / 16.667; // 60fps 基准帧，供像素/帧实体换算
        
        if (!this.isPaused) {
            try {
                // 更新游戏状态
                this.update(deltaTime);
                
                // 绘制游戏画面
                this.draw();
            } catch (error) {
                console.error('游戏循环错误:', error);
                // 即使出错也要继续游戏循环
                this.animationId = requestAnimationFrame((ts) => this.gameLoop(ts));
                return;
            }
        }
        
        // 继续游戏循环
        this.animationId = requestAnimationFrame((ts) => this.gameLoop(ts));
    }

    // 更新游戏状态
    update(deltaTime) {
        // 更新游戏时间
        this.gameTime += deltaTime;
        
        // 检查BOSS出场CG
        if (this.bossCgActive) {
            this.updateBossCg(deltaTime);
            return;
        }
        
        // 更新玩家
        this.player.update(deltaTime, this.bulletManager);
        
        // 更新第二个玩家
        if (this.isTwoPlayer) {
            this.player2.update(deltaTime, this.bulletManager);
        }
        
        // 更新子弹
        this.bulletManager.update(this.frameScale);
        
        // 更新敌人
        const playerX = this.isTwoPlayer ? (this.player.x + this.player2.x) / 2 : this.player.x + this.player.width / 2;
        const playerY = this.isTwoPlayer ? (this.player.y + this.player2.y) / 2 : this.player.y + this.player.height / 2;
        const enemyBullets = this.enemyManager.update(deltaTime, playerX, playerY);
        if (enemyBullets) {
            enemyBullets.forEach(bullet => {
                this.bulletManager.addBullet(bullet.x, bullet.y, 'enemy', {
                    damage: bullet.damage,
                    vx: bullet.vx || 0,
                    vy: bullet.vy,
                    width: 10, height: 10,
                    color: '#e879f9'
                });
            });
        }
        
        // 波次全部打完后生成BOSS
        if (this.bossPhase === 'pending' && this.enemyManager.isAllResolved()) {
            this.bossPhase = 'active';
            this.bossManager.spawnBoss();
            this.waveBanner = { text: '⚠ BOSS 来袭 ⚠', timer: 0, duration: 2200 };
            if (window.AudioManager) window.AudioManager.playSound('bossSpawn');
        }
        
        // 更新BOSS
        const bossResult = this.bossManager.update(deltaTime, playerX, playerY);
        if (bossResult) {
            (bossResult.bullets || []).forEach(bullet => {
                this.bulletManager.addBullet(bullet.x, bullet.y, 'enemy', {
                    damage: bullet.damage,
                    vx: bullet.vx || 0,
                    vy: bullet.vy,
                    width: 11, height: 11,
                    color: '#f0abfc'
                });
            });
            if (bossResult.summon > 0) {
                this.enemyManager.spawnSummon(bossResult.summon);
            }
            if (bossResult.phaseChanged) {
                this.waveBanner = { text: '⚠ BOSS 狂暴 ⚠', timer: 0, duration: 1800 };
                this.screenFlash = { alpha: 0.7, duration: 350, timer: 0 };
                if (window.AudioManager) window.AudioManager.playSound('bossSpawn');
            }
            
            if (bossResult.defeated) {
                // BOSS被击败
                this.bossPhase = 'defeated';
                this.score += 1000;
                this.addFloatingText(400, 240, 'BOSS 击破 +1000', '#ffd54f', 30);
                if (this.isTwoPlayer) {
                    this.player2Score += 1000;
                }
                
                // 创建BOSS击败特效
                this.createBossDefeatEffect(this.bossManager.getBoss().x + this.bossManager.getBoss().width / 2, this.bossManager.getBoss().y + this.bossManager.getBoss().height / 2);
                
                // 播放爆炸音效
                if (window.AudioManager) {
                    window.AudioManager.playSound('explosion');
                }
                
                this.checkLevelComplete();
            }
        }

        // 更新道具（含向玩家磁吸）
        this.powerupManager.update(this.frameScale);
        this.powerupManager.getPowerups().forEach(p => {
            const dx = (this.player.x + this.player.width / 2) - (p.x + p.width / 2);
            const dy = (this.player.y + this.player.height / 2) - (p.y + p.height / 2);
            const dist = Math.hypot(dx, dy);
            if (dist < 130 && dist > 1) {
                // 磁吸 192 像素/秒（原 3.2 像素/帧 @60fps）
                p.x += dx / dist * 192 * deltaTime / 1000;
                p.y += dy / dist * 192 * deltaTime / 1000;
            }
        });

        // 连击衰减
        if (this.combo > 0) {
            this.comboTimer -= deltaTime;
            if (this.comboTimer <= 0) this.combo = 0;
        }
        // 得分飘字
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.y -= deltaTime * 0.045;
            ft.timer += deltaTime;
            if (ft.timer >= ft.duration) this.floatingTexts.splice(i, 1);
        }
        // 受击闪红衰减
        if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - deltaTime / 350);
        // 波次横幅
        const curWave = this.enemyManager.getWave();
        if (curWave !== this.lastWaveSeen && this.gameState === 'playing') {
            this.lastWaveSeen = curWave;
            this.waveBanner = { text: `第 ${curWave} 波`, timer: 0, duration: 1600 };
        }
        if (this.waveBanner) {
            this.waveBanner.timer += deltaTime;
            if (this.waveBanner.timer >= this.waveBanner.duration) this.waveBanner = null;
        }

        // 更新爆炸效果
        this.updateExplosions(this.frameScale);

        // 更新粒子效果
        this.updateParticles(this.frameScale);

        // 检测碰撞
        this.detectCollisions();

        // 检查游戏结束
        this.checkGameOver();

        // 检查关卡是否完成
        this.checkLevelComplete();

        // 检查动态难度
        this.checkDynamicDifficulty();

        // 更新屏幕高亮效果
        this.updateScreenFlash(deltaTime);

        // 检查成就
        this.checkAchievements();

        // 更新成就通知
        this.updateAchievementNotifications(deltaTime);

        // 更新UI
        this.updateUI();
    }

    // 检查关卡是否完成：打完所有波次（BOSS关含击败BOSS）且击毁率达标才胜利
    checkLevelComplete() {
        if (this.gameState !== 'playing') return;
        const level = this.levels[this.selectedLevel - 1];
        if (!level) return;
        if (!this.enemyManager.isAllResolved()) return;
        if (level.boss && this.bossPhase !== 'defeated') return;

        if (this.enemyManager.getKillRatio() >= this.winKillRatio) {
            this.levelComplete();
        } else {
            this.levelFailed();
        }
    }

    // 击毁率不足：任务失败
    levelFailed() {
        const ratio = Math.round(this.enemyManager.getKillRatio() * 100);
        this.gameOver();
        const title = document.getElementById('game-over-title');
        if (title) title.textContent = `任务失败：击毁率 ${ratio}%（需 ${Math.round(this.winKillRatio * 100)}%）`;
    }

    // 得分飘字
    addFloatingText(x, y, text, color, size) {
        this.floatingTexts.push({
            x: x, y: y, text: text,
            color: color || '#ffd54f', size: size || 18,
            timer: 0, duration: 900
        });
    }

    // 玩家实际受击时的反馈：闪红+震屏+断连击
    onPlayerDamaged() {
        this.damageFlash = 0.45;
        this.combo = 0;
        Utils.shakeScreen(this.canvas, 6, 300);
    }

    // 关卡完成
    levelComplete() {
        this.isRunning = false;
        this.gameState = 'victory';
        
        // 取消动画帧
        cancelAnimationFrame(this.animationId);
        
        // 更新最高分
        this.updateHighScore();
        
        // 显示胜利界面
        this.showMenu('victory');
        
        // 更新胜利界面UI
        document.getElementById('victory-score').textContent = this.score;
        const killEl = document.getElementById('victory-killrate');
        if (killEl) killEl.textContent = Math.round(this.enemyManager.getKillRatio() * 100) + '%';
        const minutes = Math.floor(this.gameTime / 60000);
        const seconds = Math.floor((this.gameTime % 60000) / 1000);
        document.getElementById('victory-time').textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        
        // 停止音乐
        if (window.AudioManager) {
            window.AudioManager.stopMusic();
            window.AudioManager.playSound('gameStart'); // 使用游戏开始音效作为胜利音效
        }
    }

    // 绘制游戏画面
    draw() {
        try {
            // 检查画布上下文是否存在
            if (!this.ctx || !this.canvas) {
                console.error('画布上下文不存在');
                return;
            }
            
            // 清空画布
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            
            // 绘制BOSS出场CG
            if (this.bossCgActive) {
                this.drawBossCg();
                return;
            }
            
            // 绘制背景
            this.drawBackground();

            // 绘制敌人
            if (this.enemyManager) {
                this.enemyManager.draw(this.ctx);
            }

            // 绘制BOSS
            if (this.bossManager) {
                this.bossManager.draw(this.ctx);
            }

            // 绘制子弹
            if (this.bulletManager) {
                this.bulletManager.draw(this.ctx);
            }

            // 绘制道具
            if (this.powerupManager) {
                this.powerupManager.draw(this.ctx);
            }

            // 绘制玩家
            if (this.player) {
                this.player.draw(this.ctx);
            }

            // 绘制第二个玩家
            if (this.isTwoPlayer && this.player2) {
                this.player2.draw(this.ctx);
            }

            // 绘制爆炸效果
            this.drawExplosions();

            // 绘制粒子效果
            this.drawParticles();

            // 绘制屏幕高亮效果
            this.drawScreenFlash();

            // 绘制成就通知
            this.drawAchievementNotifications();

            // 画布内 HUD（始终可见）
            this.drawHUD();

            // 得分飘字
            this.floatingTexts.forEach(ft => {
                this.ctx.save();
                this.ctx.globalAlpha = 1 - ft.timer / ft.duration;
                this.ctx.font = `bold ${ft.size}px Arial`;
                this.ctx.fillStyle = ft.color;
                this.ctx.textAlign = 'center';
                this.ctx.shadowColor = ft.color;
                this.ctx.shadowBlur = 8;
                this.ctx.fillText(ft.text, ft.x, ft.y);
                this.ctx.restore();
            });

            // 波次横幅
            if (this.waveBanner) {
                const a = Math.sin(Math.PI * this.waveBanner.timer / this.waveBanner.duration);
                this.ctx.save();
                this.ctx.globalAlpha = Math.max(0, a);
                this.ctx.font = 'bold 44px Arial';
                this.ctx.fillStyle = '#ffffff';
                this.ctx.textAlign = 'center';
                this.ctx.shadowColor = '#38bdf8';
                this.ctx.shadowBlur = 24;
                this.ctx.fillText(this.waveBanner.text, 400, 280);
                this.ctx.restore();
            }

            // 受击闪红
            if (this.damageFlash > 0) {
                this.ctx.save();
                this.ctx.globalAlpha = this.damageFlash;
                this.ctx.fillStyle = '#ef4444';
                this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
                this.ctx.restore();
            }
        } catch (error) {
            console.error('绘制错误:', error);
        }
    }

    // 绘制背景（滚动星空）
    drawBackground() {
        this.ctx.fillStyle = '#0f172a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        if (!this.stars.length) this.initStars();
        this.ctx.fillStyle = '#ffffff';
        this.stars.forEach(star => {
            star.y += star.speed * (this.frameScale || 1);
            if (star.y > 612) { star.y = -12; star.x = Math.random() * 800; }
            this.ctx.globalAlpha = star.alpha !== undefined ? star.alpha : 0.6;
            // 近层星画成竖线拖尾，速度感更强
            const trail = star.speed > 2.5 ? star.speed * 4 : star.size;
            this.ctx.fillRect(star.x, star.y, star.size, trail);
        });
        this.ctx.globalAlpha = 1;
        // 活动区域上界提示线（下45%）：让约束可见，玩家知道能飞多高
        this.ctx.save();
        this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
        this.ctx.setLineDash([8, 8]);
        this.ctx.beginPath();
        this.ctx.moveTo(0, 330);
        this.ctx.lineTo(800, 330);
        this.ctx.stroke();
        this.ctx.restore();
    }

    // 画布内 HUD：分数/生命/波次/击毁率/火力/技能/连击
    drawHUD() {
        const ctx = this.ctx;
        ctx.save();
        ctx.fillStyle = 'rgba(10, 10, 30, 0.55)';
        ctx.fillRect(0, 0, 800, 42);
        ctx.font = 'bold 17px Arial';
        ctx.textBaseline = 'middle';

        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffd54f';
        ctx.fillText(`分数 ${this.score}`, 14, 22);

        ctx.fillStyle = '#f87171';
        ctx.fillText('生命 ' + '♥'.repeat(Math.max(0, this.player.lives)), 170, 22);

        ctx.fillStyle = '#7dd3fc';
        const waveText = this.bossPhase === 'active' ? 'BOSS战' :
            `波次 ${this.enemyManager.getWave()}/${this.enemyManager.getTotalWaves()}`;
        ctx.fillText(waveText, 330, 22);

        ctx.fillStyle = '#a7f3d0';
        ctx.fillText(`击毁 ${Math.round(this.enemyManager.getKillRatio() * 100)}%`, 460, 22);

        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`火力 Lv.${this.player.weaponLevel}`, 570, 22);

        ctx.textAlign = 'right';
        const cd = this.player.skillCooldown;
        ctx.fillStyle = cd > 0 ? '#94a3b8' : '#c084fc';
        ctx.fillText(cd > 0 ? `技能 ${Math.ceil(cd / 1000)}s` : '技能就绪(Q)', 786, 22);

        // 连击
        if (this.combo >= 2) {
            ctx.textAlign = 'center';
            ctx.font = `bold ${22 + Math.min(14, this.combo)}px Arial`;
            ctx.fillStyle = '#fb923c';
            ctx.shadowColor = '#fb923c';
            ctx.shadowBlur = 14;
            ctx.fillText(`${this.combo} 连击!`, 400, 72);
        }

        // 双人模式玩家2状态
        if (this.isTwoPlayer) {
            ctx.textAlign = 'left';
            ctx.font = 'bold 15px Arial';
            ctx.fillStyle = '#f9a8d4';
            ctx.fillText(`玩家2 生命 ${'♥'.repeat(Math.max(0, this.player2.lives))}`, 14, 62);
        }
        ctx.restore();
    }

    // 检测碰撞
    detectCollisions() {
        try {
            const playerRect = this.player.getRect();
            
            // 玩家与敌人碰撞
            this.checkPlayerEnemyCollisions(playerRect);
            
            // 玩家与BOSS碰撞
            this.checkPlayerBossCollisions(playerRect);
            
            // 玩家与道具碰撞
            this.checkPlayerPowerupCollisions(playerRect);
            
            // 子弹与敌人碰撞
            this.checkBulletEnemyCollisions();
            
            // 双人对抗模式：玩家之间的碰撞
            if (this.isTwoPlayer && this.gameMode === 'vs') {
                this.checkPlayerPlayerCollision(playerRect);
            }
        } catch (error) {
            console.error('碰撞检测错误:', error);
        }
    }
    
    // 检查玩家与敌人碰撞
    checkPlayerEnemyCollisions(playerRect) {
        const enemies = this.enemyManager.getEnemies();
        for (let i = enemies.length - 1; i >= 0; i--) {
            const enemy = enemies[i];
            if (!enemy.isActive()) continue;
            const enemyRect = enemy.getRect();
            
            // 玩家1与敌人碰撞
            if (Utils.checkCollision(playerRect, enemyRect)) {
                this.handlePlayerEnemyCollision(this.player, enemy);
            }
            
            // 玩家2与敌人碰撞
            if (this.isTwoPlayer) {
                const player2Rect = this.player2.getRect();
                if (Utils.checkCollision(player2Rect, enemyRect)) {
                    this.handlePlayerEnemyCollision(this.player2, enemy, true);
                }
            }
        }
    }
    
    // 处理玩家与敌人碰撞
    handlePlayerEnemyCollision(player, enemy, isPlayer2 = false) {
        // 玩家受到伤害（护盾/无敌时不扣血也不闪红）
        if (player.takeDamage(enemy.damage) && !isPlayer2) this.onPlayerDamaged();
        if (isPlayer2) {
            this.player2Lives = player.lives;
        }
        
        // 敌人被击败
        enemy.takeDamage(999);
        
        // 创建爆炸效果
        this.createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
        
        // 播放爆炸音效
        if (window.AudioManager) {
            window.AudioManager.playSound('explosion');
        }
        
        // 屏幕震动
        Utils.shakeScreen(this.canvas);
    }
    
    // 检查玩家与BOSS碰撞
    checkPlayerBossCollisions(playerRect) {
        if (this.bossManager.isBossActive()) {
            const boss = this.bossManager.getBoss();
            const bossRect = boss.getRect();
            
            // 玩家1与BOSS碰撞
            if (Utils.checkCollision(playerRect, bossRect)) {
                if (this.player.takeDamage(boss.damage)) this.onPlayerDamaged();
            }
            
            // 玩家2与BOSS碰撞
            if (this.isTwoPlayer) {
                const player2Rect = this.player2.getRect();
                if (Utils.checkCollision(player2Rect, bossRect)) {
                    this.player2.takeDamage(boss.damage);
                    this.player2Lives = this.player2.lives;
                    Utils.shakeScreen(this.canvas);
                }
            }
        }
    }
    
    // 检查玩家与道具碰撞
    checkPlayerPowerupCollisions(playerRect) {
        const powerups = this.powerupManager.getPowerups();
        for (let i = powerups.length - 1; i >= 0; i--) {
            const powerup = powerups[i];
            if (!powerup.isActive()) continue;
            const powerupRect = powerup.getRect();
            
            // 玩家1与道具碰撞
            if (Utils.checkCollision(playerRect, powerupRect)) {
                this.handlePlayerPowerupCollision(this.player, powerup);
            }
            
            // 玩家2与道具碰撞
            if (this.isTwoPlayer) {
                const player2Rect = this.player2.getRect();
                if (Utils.checkCollision(player2Rect, powerupRect)) {
                    this.handlePlayerPowerupCollision(this.player2, powerup);
                }
            }
        }
    }
    
    // 处理玩家与道具碰撞
    handlePlayerPowerupCollision(player, powerup) {
        // 玩家收集道具
        player.collectPowerup(powerup);
        
        // 道具被收集
        powerup.destroy();
        
        // 播放道具收集音效
        if (window.AudioManager) {
            window.AudioManager.playSound('powerup');
        }
        
        // 创建道具获取特效
        this.createPowerupEffect(powerup.x + powerup.width / 2, powerup.y + powerup.height / 2);
    }
    
    // 检查子弹与敌人碰撞
    checkBulletEnemyCollisions() {
        const bullets = this.bulletManager.getBullets();
        const enemies = this.enemyManager.getEnemies();
        
        for (let i = bullets.length - 1; i >= 0; i--) {
            const bullet = bullets[i];
            if (bullet.type === 'player') {
                // 玩家子弹与敌人碰撞
                for (let j = enemies.length - 1; j >= 0; j--) {
                    const enemy = enemies[j];
                    if (!enemy.isActive()) continue;
                    const enemyRect = enemy.getRect();
                    
                    if (Utils.checkCollision({ x: bullet.x, y: bullet.y, width: bullet.width, height: bullet.height }, enemyRect)) {
                        this.handleBulletEnemyCollision(bullet, enemy);
                        break;
                    }
                }
                
                // 玩家子弹与BOSS碰撞
                if (this.bossManager.isBossActive()) {
                    const boss = this.bossManager.getBoss();
                    const bossRect = boss.getRect();
                    
                    if (Utils.checkCollision({ x: bullet.x, y: bullet.y, width: bullet.width, height: bullet.height }, bossRect)) {
                        this.handleBulletBossCollision(bullet, boss);
                    }
                }
            } else if (bullet.type === 'enemy') {
                // 敌人子弹与玩家碰撞
                this.checkEnemyBulletPlayerCollision(bullet);
            }
        }
    }
    
    // 处理子弹与敌人碰撞
    handleBulletEnemyCollision(bullet, enemy) {
        // 敌人受到伤害
        const defeated = enemy.takeDamage(bullet.damage);
        
        // 子弹被销毁
        bullet.destroy();
        
        if (defeated) {
            // 敌人被击败：连击与得分飘字
            this.combo++;
            this.comboTimer = 3000;
            const bonus = Math.floor(this.combo / 10) * 5;
            this.score += enemy.points + bonus;
            this.addFloatingText(enemy.x + enemy.width / 2, enemy.y,
                `+${enemy.points + bonus}`, bonus > 0 ? '#fb923c' : '#ffd54f', bonus > 0 ? 22 : 17);
            
            // 解锁第一滴血成就
            if (!this.achievements.first_blood.unlocked) {
                this.unlockAchievement('first_blood');
            }
            
            // 创建爆炸效果
            this.createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
            
            // 播放爆炸音效
            if (window.AudioManager) {
                window.AudioManager.playSound('explosion');
            }
            
            // 生成道具：携带必掉，否则 18% 概率掉落
            if (enemy.hasPowerup) {
                this.powerupManager.addPowerup(enemy.powerupType, enemy.x, enemy.y);
            } else if (Math.random() < 0.18) {
                this.powerupManager.spawnRandomPowerup(enemy.x, enemy.y);
            }
        }
    }
    
    // 处理子弹与BOSS碰撞
    handleBulletBossCollision(bullet, boss) {
        // BOSS受到伤害
        const defeated = boss.takeDamage(bullet.damage);
        
        // 子弹被销毁
        bullet.destroy();
        
        if (defeated) {
            // BOSS被击败（分数在 update 的 defeated 路径统一结算）

            // 创建爆炸效果
            this.createExplosion(boss.x + boss.width / 2, boss.y + boss.height / 2, 100);
            
            // 播放爆炸音效
            if (window.AudioManager) {
                window.AudioManager.playSound('explosion');
            }
        }
    }
    
    // 检查敌人子弹与玩家碰撞
    checkEnemyBulletPlayerCollision(bullet) {
        const playerRect = this.player.getRect();
        
        // 敌人子弹与玩家1碰撞
        if (Utils.checkCollision({ x: bullet.x, y: bullet.y, width: bullet.width, height: bullet.height }, playerRect)) {
            this.handleEnemyBulletPlayerCollision(bullet, this.player);
        }
        
        // 敌人子弹与玩家2碰撞
        if (this.isTwoPlayer) {
            const player2Rect = this.player2.getRect();
            if (Utils.checkCollision({ x: bullet.x, y: bullet.y, width: bullet.width, height: bullet.height }, player2Rect)) {
                this.handleEnemyBulletPlayerCollision(bullet, this.player2, true);
            }
        }
    }
    
    // 处理敌人子弹与玩家碰撞
    handleEnemyBulletPlayerCollision(bullet, player, isPlayer2 = false) {
        // 玩家受到伤害
        if (player.takeDamage(bullet.damage) && !isPlayer2) this.onPlayerDamaged();
        if (isPlayer2) {
            this.player2Lives = player.lives;
        }
        
        // 子弹被销毁
        bullet.destroy();
        
        // 创建爆炸效果
        this.createExplosion(bullet.x, bullet.y, 20);
        
        // 播放击中音效
        if (window.AudioManager) {
            window.AudioManager.playSound('hit');
        }
        
        // 屏幕震动
        Utils.shakeScreen(this.canvas);
    }
    
    // 检查玩家之间的碰撞（双人对抗模式）
    checkPlayerPlayerCollision(playerRect) {
        const player2Rect = this.player2.getRect();
        if (Utils.checkCollision(playerRect, player2Rect)) {
            // 玩家互相受到伤害
            this.player.takeDamage(1);
            this.player2.takeDamage(1);
            this.player2Lives = this.player2.lives;
            
            // 创建爆炸效果
            const x = (this.player.x + this.player2.x) / 2;
            const y = (this.player.y + this.player2.y) / 2;
            this.createExplosion(x, y, 50);
            
            // 播放爆炸音效
            if (window.AudioManager) {
                window.AudioManager.playSound('explosion');
            }
            
            // 屏幕震动
            Utils.shakeScreen(this.canvas);
        }
    }

    // 检测爆炸效果
    updateExplosions(frameScale = 1) {
        for (let i = this.explosions.length - 1; i >= 0; i--) {
            const explosion = this.explosions[i];
            explosion.size = Math.min(explosion.maxSize, explosion.size + explosion.speed * frameScale);
            explosion.alpha -= 0.035 * frameScale;
            
            if (explosion.alpha <= 0) {
                this.explosions.splice(i, 1);
            }
        }
    }

    // 绘制爆炸效果
    drawExplosions() {
        this.explosions.forEach(explosion => {
            this.ctx.save();
            // 外层火光
            this.ctx.globalAlpha = explosion.alpha * 0.55;
            this.ctx.fillStyle = '#f97316';
            this.ctx.shadowColor = '#f97316';
            this.ctx.shadowBlur = 30;
            this.ctx.beginPath();
            this.ctx.arc(explosion.x, explosion.y, explosion.size, 0, Math.PI * 2);
            this.ctx.fill();
            // 内层亮核
            this.ctx.globalAlpha = explosion.alpha;
            this.ctx.fillStyle = '#fde68a';
            this.ctx.beginPath();
            this.ctx.arc(explosion.x, explosion.y, explosion.size * 0.5, 0, Math.PI * 2);
            this.ctx.fill();
            // 冲击波环
            this.ctx.globalAlpha = explosion.alpha * 0.8;
            this.ctx.strokeStyle = '#ffffff';
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.arc(explosion.x, explosion.y, explosion.size * 1.25, 0, Math.PI * 2);
            this.ctx.stroke();
            this.ctx.restore();
        });
    }

    // 创建爆炸效果
    createExplosion(x, y, size = 40) {
        this.explosions.push({
            x: x,
            y: y,
            size: 0,
            maxSize: size,
            speed: 3,
            alpha: 1
        });
        
        // 多色爆炸粒子
        ['#f97316', '#fde68a', '#ef4444'].forEach(color => {
            this.particles = this.particles.concat(Utils.createParticles(x, y, 22, {
                size: 3.5,
                color: color,
                speed: 5.5
            }));
        });
    }
    
    // 创建道具获取特效
    createPowerupEffect(x, y) {
        // 创建粒子汇聚效果
        const particles = Utils.createParticles(x, y, 30, {
            size: 2,
            color: '#38bdf8',
            speed: 3
        });
        this.particles = this.particles.concat(particles);
        
        // 创建屏幕高亮效果
        this.screenFlash = {
            alpha: 0.8,
            duration: 300,
            timer: 0
        };
    }
    
    // 绘制屏幕高亮效果
    drawScreenFlash() {
        if (this.screenFlash) {
            this.ctx.save();
            this.ctx.globalAlpha = this.screenFlash.alpha;
            this.ctx.fillStyle = '#38bdf8';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.restore();
        }
    }
    
    // 更新屏幕高亮效果
    updateScreenFlash(deltaTime) {
        if (this.screenFlash) {
            this.screenFlash.timer += deltaTime;
            if (this.screenFlash.timer >= this.screenFlash.duration) {
                this.screenFlash = null;
            } else {
                this.screenFlash.alpha = 0.8 * (1 - this.screenFlash.timer / this.screenFlash.duration);
            }
        }
    }
    
    // 创建BOSS击败特效
    createBossDefeatEffect(x, y) {
        // 创建大型爆炸效果
        this.explosions.push({
            x: x,
            y: y,
            size: 0,
            maxSize: 200,
            speed: 5,
            alpha: 1
        });
        
        // 创建多色粒子效果
        for (let i = 0; i < 100; i++) {
            const particles = Utils.createParticles(x, y, 20, {
                size: 4,
                color: i % 2 === 0 ? '#ff6b6b' : '#38bdf8',
                speed: 8
            });
            this.particles = this.particles.concat(particles);
        }
        
        // 创建碎片效果
        for (let i = 0; i < 20; i++) {
            const angle = (Math.PI * 2 / 20) * i;
            const fragment = {
                x: x,
                y: y,
                size: Utils.random(5, 15),
                color: '#f59e0b',
                speed: Utils.random(3, 6),
                vx: Math.cos(angle) * Utils.random(3, 6),
                vy: Math.sin(angle) * Utils.random(3, 6),
                life: 120,
                alpha: 1
            };
            this.particles.push(fragment);
        }
        
        // 创建全屏光效
        this.screenFlash = {
            alpha: 1,
            duration: 500,
            timer: 0
        };
        
        // 屏幕震动
        if (this.canvas) {
            Utils.shakeScreen(this.canvas, 10, 500);
        }
    }

    // 更新粒子效果
    updateParticles(frameScale = 1) {
        Utils.updateParticles(this.particles, frameScale);
    }

    // 绘制粒子效果
    drawParticles() {
        Utils.drawParticles(this.ctx, this.particles);
    }

    // 检查游戏结束
    checkGameOver() {
        if (!this.player.isAlive() || (this.isTwoPlayer && !this.player2.isAlive())) {
            this.gameOver();
        }
    }

    // 游戏结束
    gameOver() {
        this.isRunning = false;
        this.gameState = 'gameOver';
        
        // 取消动画帧
        cancelAnimationFrame(this.animationId);
        
        // 更新最高分
        this.updateHighScore();
        
        // 显示游戏结束界面
        const title = document.getElementById('game-over-title');
        if (title) title.textContent = '游戏结束';
        this.showMenu('game-over');
        
        // 更新游戏结束UI
        document.getElementById('final-score').textContent = this.score;
        document.getElementById('high-score').textContent = this.highScore;
        
        // 停止音乐
        if (window.AudioManager) {
            window.AudioManager.stopMusic();
            window.AudioManager.playSound('gameOver');
        }
    }

    // 暂停游戏
    pauseGame() {
        if (this.gameState === 'playing') {
            this.isPaused = true;
            this.gameState = 'paused';
            
            // 显示暂停菜单
            this.showMenu('pause-menu');
            
            // 暂停音频
            if (window.AudioManager) {
                window.AudioManager.suspend();
            }
        }
    }

    // 继续游戏
    resumeGame() {
        if (this.gameState === 'paused') {
            this.isPaused = false;
            this.gameState = 'playing';
            
            // 隐藏暂停菜单
            this.showMenu('game-play');
            
            // 恢复音频
            if (window.AudioManager) {
                window.AudioManager.resume();
            }
            
            // 继续游戏循环
            this.lastTime = performance.now();
            this.gameLoop();
        }
    }

    // 重新开始游戏
    restartGame() {
        this.isPaused = false;
        this.startGame();
    }

    // 投降
    surrender() {
        if (this.gameState === 'playing') {
            this.player.surrender();
            this.gameOver();
        }
    }

    // 返回主菜单
    backToMenu() {
        this.isRunning = false;
        this.gameState = 'menu';
        
        // 取消动画帧
        cancelAnimationFrame(this.animationId);
        
        // 停止音乐
        if (window.AudioManager) {
            window.AudioManager.stopMusic();
        }
        
        // 显示主菜单
        this.showMenu('main-menu');
    }

    // 显示菜单
    showMenu(menuId) {
        // 隐藏所有菜单
        document.querySelectorAll('.menu').forEach(menu => {
            menu.classList.remove('active');
        });
        
        // 显示指定菜单
        document.getElementById(menuId).classList.add('active');
    }

    // 显示排行榜
    showLeaderboard() {
        const leaderboardList = document.getElementById('leaderboard-list');
        leaderboardList.innerHTML = '';
        
        // 加载排行榜数据
        const leaderboard = Utils.loadData('leaderboard', []);
        
        if (leaderboard.length === 0) {
            leaderboardList.innerHTML = '<div class="empty-leaderboard">暂无记录</div>';
        } else {
            leaderboard.forEach((score, index) => {
                const item = document.createElement('div');
                item.className = 'leaderboard-item';
                item.innerHTML = `<span class="rank">${index + 1}</span><span class="score">${score}</span>`;
                leaderboardList.appendChild(item);
            });
        }
        
        // 显示排行榜菜单
        this.showMenu('leaderboard-menu');
    }
    
    // 显示成就展馆
    showAchievementGallery() {
        const achievementList = document.getElementById('achievement-list');
        achievementList.innerHTML = '';
        
        // 更新成就统计
        document.getElementById('unlocked-count').textContent = this.unlockedAchievements.length;
        document.getElementById('achievement-points').textContent = this.achievementPoints;
        
        // 按解锁时间排序成就
        const sortedAchievements = Object.values(this.achievements).sort((a, b) => {
            if (!a.unlocked) return 1;
            if (!b.unlocked) return -1;
            return new Date(b.unlockedAt) - new Date(a.unlockedAt);
        });
        
        sortedAchievements.forEach(achievement => {
            const item = document.createElement('div');
            item.className = `achievement-item ${achievement.unlocked ? 'unlocked' : 'locked'}`;
            
            const unlockedDate = achievement.unlockedAt ? new Date(achievement.unlockedAt).toLocaleString() : '未解锁';
            
            item.innerHTML = `
                <div class="achievement-icon">${achievement.icon}</div>
                <div class="achievement-info">
                    <div class="achievement-name">${achievement.name}</div>
                    <div class="achievement-description">${achievement.description}</div>
                    <div class="achievement-date">${unlockedDate}</div>
                </div>
                <div class="achievement-points">${achievement.points} 点</div>
            `;
            
            achievementList.appendChild(item);
        });
        
        // 显示成就展馆菜单
        this.showMenu('achievement-gallery');
    }

    // 保存设置
    saveSettings() {
        this.settings.sound = document.getElementById('sound').checked;
        this.settings.music = document.getElementById('music').checked;
        this.settings.difficulty = document.getElementById('difficulty').value;
        
        // 应用设置
        if (window.AudioManager) {
            window.AudioManager.setSoundEnabled(this.settings.sound);
            window.AudioManager.setMusicEnabled(this.settings.music);
        }
        
        // 保存设置到localStorage
        Utils.saveData('settings', this.settings);
        
        // 显示主菜单
        this.showMenu('main-menu');
    }

    // 加载设置
    loadSettings() {
        const savedSettings = Utils.loadData('settings', null);
        if (savedSettings) {
            this.settings = savedSettings;
            
            // 更新设置UI
            document.getElementById('sound').checked = this.settings.sound;
            document.getElementById('music').checked = this.settings.music;
            document.getElementById('difficulty').value = this.settings.difficulty;
        }
    }

    // 加载最高分
    loadHighScore() {
        this.highScore = Utils.loadData('highScore', 0);
    }

    // 更新最高分
    updateHighScore() {
        if (this.score > this.highScore) {
            this.highScore = this.score;
            Utils.saveData('highScore', this.highScore);
            
            // 更新排行榜
            Utils.updateLeaderboard(this.score);
        }
    }

    // 检查动态难度
    checkDynamicDifficulty() {
        // 找到当前积分对应的难度级别
        let newDifficultyLevel = 1;
        let newBgm = 'easy';
        
        for (let i = this.scoreThresholds.length - 1; i >= 0; i--) {
            if (this.score >= this.scoreThresholds[i].score) {
                newDifficultyLevel = this.scoreThresholds[i].difficulty;
                newBgm = this.scoreThresholds[i].bgm;
                break;
            }
        }
        
        // 更新难度
        if (newDifficultyLevel !== this.difficultyLevel) {
            this.difficultyLevel = newDifficultyLevel;
            this.enemyManager.setDifficulty(this.difficultyLevel);
        }
        
        // 切换BGM
        if (newBgm !== this.currentBgm) {
            this.currentBgm = newBgm;
            if (window.AudioManager) {
                window.AudioManager.stopMusic();
                window.AudioManager.playMusic(this.currentBgm);
            }
        }
        
        // BOSS 由关卡波次流程触发，不再按积分触发
    }
    
    // 检查BOSS生成条件
    checkBossSpawn() {
        // 当积分达到8000且尚未生成BOSS时触发
        if (this.score >= 8000 && !this.bossSpawned && !this.bossManager.isBossActive()) {
            this.triggerBossCg();
        }
    }
    
    // 触发BOSS出场CG
    triggerBossCg() {
        this.bossCgActive = true;
        this.bossCgTimer = 0;
        this.isPaused = true;
        
        // 播放BOSS出场音效
        if (window.AudioManager) {
            window.AudioManager.stopMusic();
            window.AudioManager.playSound('bossSpawn');
        }
    }
    
    // 绘制BOSS出场CG
    drawBossCg() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.save();
        this.ctx.font = '48px Arial';
        this.ctx.fillStyle = '#ff6b6b';
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = '#ff6b6b';
        this.ctx.shadowBlur = 20;
        this.ctx.fillText('最终BOSS', this.canvas.width / 2, this.canvas.height / 2 - 50);
        
        this.ctx.font = '24px Arial';
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillText('即将到来...', this.canvas.width / 2, this.canvas.height / 2 + 20);
        this.ctx.restore();
    }
    
    // 更新BOSS出场CG
    updateBossCg(deltaTime) {
        this.bossCgTimer += deltaTime;
        
        if (this.bossCgTimer >= 3000) { // 3秒CG
            this.bossCgActive = false;
            this.isPaused = false;
            this.bossSpawned = true;
            this.bossManager.spawnBoss();
            
            // 播放最终BGM
            if (window.AudioManager) {
                window.AudioManager.playMusic('final');
            }
        }
    }
    
    // 加载成就
    loadAchievements() {
        const savedAchievements = Utils.loadData('achievements', null);
        if (savedAchievements) {
            this.achievements = savedAchievements.achievements;
            this.unlockedAchievements = savedAchievements.unlockedAchievements;
            this.achievementPoints = savedAchievements.achievementPoints;
        }
    }
    
    // 保存成就
    saveAchievements() {
        const achievementData = {
            achievements: this.achievements,
            unlockedAchievements: this.unlockedAchievements,
            achievementPoints: this.achievementPoints
        };
        Utils.saveData('achievements', achievementData);
    }
    
    // 解锁成就
    unlockAchievement(achievementId) {
        const achievement = this.achievements[achievementId];
        if (achievement && !achievement.unlocked) {
            achievement.unlocked = true;
            achievement.unlockedAt = new Date().toISOString();
            this.unlockedAchievements.push(achievement);
            this.achievementPoints += achievement.points;
            
            // 添加成就通知
            this.achievementNotifications.push({
                id: achievementId,
                name: achievement.name,
                icon: achievement.icon,
                timer: 0,
                duration: 3000
            });
            
            // 保存成就
            this.saveAchievements();
            
            // 播放成就解锁音效
            if (window.AudioManager) {
                window.AudioManager.playSound('achievement');
            }
        }
    }
    
    // 检查成就解锁条件
    checkAchievements() {
        // 得分类成就
        if (this.score >= 1000 && !this.achievements.score_1000.unlocked) {
            this.unlockAchievement('score_1000');
        }
        if (this.score >= 5000 && !this.achievements.score_5000.unlocked) {
            this.unlockAchievement('score_5000');
        }
        if (this.score >= 10000 && !this.achievements.score_10000.unlocked) {
            this.unlockAchievement('score_10000');
        }
        
        // 生存类成就
        if (this.gameTime >= 600000 && !this.achievements.survivor.unlocked) { // 10分钟
            this.unlockAchievement('survivor');
        }
    }
    
    // 更新成就通知
    updateAchievementNotifications(deltaTime) {
        for (let i = this.achievementNotifications.length - 1; i >= 0; i--) {
            const notification = this.achievementNotifications[i];
            notification.timer += deltaTime;
            if (notification.timer >= notification.duration) {
                this.achievementNotifications.splice(i, 1);
            }
        }
    }
    
    // 绘制成就通知
    drawAchievementNotifications() {
        this.achievementNotifications.forEach((notification, index) => {
            const y = 50 + index * 60;
            const alpha = 1 - (notification.timer / notification.duration);
            
            this.ctx.save();
            this.ctx.globalAlpha = alpha;
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
            this.ctx.roundRect(20, y, 300, 50, 10);
            this.ctx.fill();
            
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = '20px Arial';
            this.ctx.textAlign = 'left';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(`${notification.icon} 成就解锁: ${notification.name}`, 30, y + 25);
            this.ctx.restore();
        });
    }
    
    // 更新UI
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('lives').textContent = this.player.lives;
        document.getElementById('wave').textContent = this.enemyManager.getWave() + '/' + this.enemyManager.getTotalWaves();
        
        // 更新技能冷却
        const skillCooldown = this.player.skillCooldown;
        if (skillCooldown > 0) {
            const cooldownText = Math.ceil(skillCooldown / 1000);
            document.getElementById('skill-cooldown').textContent = `${cooldownText}s`;
        } else {
            document.getElementById('skill-cooldown').textContent = '就绪';
        }
        
        // 双人游戏模式UI
        if (this.isTwoPlayer) {
            // 确保双人游戏UI元素存在
            if (!document.getElementById('player2-score')) {
                const gameInfo = document.querySelector('.game-info');
                const player2Score = document.createElement('div');
                player2Score.className = 'score';
                player2Score.id = 'player2-score';
                player2Score.innerHTML = '玩家2分数: <span id="player2-score-value">0</span>';
                gameInfo.appendChild(player2Score);
                
                const player2Lives = document.createElement('div');
                player2Lives.className = 'lives';
                player2Lives.id = 'player2-lives';
                player2Lives.innerHTML = '玩家2生命: <span id="player2-lives-value">3</span>';
                gameInfo.appendChild(player2Lives);
                
                const player2Skill = document.createElement('div');
                player2Skill.className = 'power';
                player2Skill.id = 'player2-skill';
                player2Skill.innerHTML = '玩家2技能: <span id="player2-skill-cooldown">就绪</span>';
                gameInfo.appendChild(player2Skill);
            }
            
            // 更新玩家2的UI
            document.getElementById('player2-score-value').textContent = this.player2Score;
            document.getElementById('player2-lives-value').textContent = this.player2.lives;
            
            // 更新玩家2的技能冷却
            const player2SkillCooldown = this.player2.skillCooldown;
            if (player2SkillCooldown > 0) {
                const cooldownText = Math.ceil(player2SkillCooldown / 1000);
                document.getElementById('player2-skill-cooldown').textContent = `${cooldownText}s`;
            } else {
                document.getElementById('player2-skill-cooldown').textContent = '就绪';
            }
        }
    }
}

// 页面加载完成后初始化游戏
let game;
window.onload = function() {
    game = new Game();
    game.init();
};