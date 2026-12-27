// 工具函数

// 随机数生成
function random(min, max) {
    return Math.random() * (max - min) + min;
}

// 随机整数生成
function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// 碰撞检测（AABB）
function checkCollision(rect1, rect2) {
    return (
        rect1.x < rect2.x + rect2.width &&
        rect1.x + rect1.width > rect2.x &&
        rect1.y < rect2.y + rect2.height &&
        rect1.y + rect1.height > rect2.y
    );
}

// 距离计算
function distance(x1, y1, x2, y2) {
    return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
}

// 角度计算
function angle(x1, y1, x2, y2) {
    return Math.atan2(y2 - y1, x2 - x1);
}

// 限制数值范围
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

// 线性插值
function lerp(start, end, factor) {
    return start + (end - start) * factor;
}

// 缓动函数
function easeOutQuad(t) {
    return t * (2 - t);
}

// 屏幕震动效果
function shakeScreen(element, intensity = 5, duration = 300) {
    element.classList.add('shake');
    setTimeout(() => {
        element.classList.remove('shake');
    }, duration);
}

// 保存数据到localStorage
function saveData(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
        console.error('保存数据失败:', e);
    }
}

// 从localStorage加载数据
function loadData(key, defaultValue = null) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : defaultValue;
    } catch (e) {
        console.error('加载数据失败:', e);
        return defaultValue;
    }
}

// 更新排行榜
function updateLeaderboard(score) {
    const leaderboard = loadData('leaderboard', []);
    leaderboard.push(score);
    leaderboard.sort((a, b) => b - a);
    leaderboard.splice(10); // 只保留前10名
    saveData('leaderboard', leaderboard);
    return leaderboard;
}

// 绘制文本
function drawText(ctx, text, x, y, options = {}) {
    const {
        font = '24px Arial',
        color = '#ffffff',
        align = 'center',
        baseline = 'middle'
    } = options;
    
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(text, x, y);
}

// 绘制渐变文本
function drawGradientText(ctx, text, x, y, gradient) {
    ctx.font = '24px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = gradient;
    ctx.fillText(text, x, y);
}

// 绘制边框
function drawBorder(ctx, rect, color = '#38bdf8', width = 2) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
}

// 绘制圆形
function drawCircle(ctx, x, y, radius, color = '#ffffff', fill = true) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    if (fill) {
        ctx.fillStyle = color;
        ctx.fill();
    } else {
        ctx.strokeStyle = color;
        ctx.stroke();
    }
}

// 绘制爆炸效果
function drawExplosion(ctx, explosion) {
    const { x, y, size, alpha } = explosion;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

// 绘制粒子效果
function drawParticle(ctx, particle) {
    const { x, y, size, color, alpha } = particle;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, size, size);
    ctx.restore();
}

// 生成粒子系统
function createParticles(x, y, count = 10, options = {}) {
    const particles = [];
    const {
        size = 2,
        color = '#38bdf8',
        speed = 2,
        life = 60
    } = options;
    
    for (let i = 0; i < count; i++) {
        const angle = random(0, Math.PI * 2);
        particles.push({
            x: x,
            y: y,
            size: random(size * 0.5, size * 1.5),
            color: color,
            speed: random(speed * 0.5, speed * 1.5),
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: life,
            alpha: 1
        });
    }
    
    return particles;
}

// 更新粒子系统
function updateParticles(particles, frameScale = 1) {
    for (let i = particles.length - 1; i >= 0; i--) {
        const particle = particles[i];
        particle.x += particle.vx * frameScale;
        particle.y += particle.vy * frameScale;
        particle.life -= frameScale;
        particle.alpha = particle.life / 60;
        
        if (particle.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

// 绘制所有粒子
function drawParticles(ctx, particles) {
    particles.forEach(particle => drawParticle(ctx, particle));
}

// 导出工具函数
window.Utils = {
    random,
    randomInt,
    checkCollision,
    distance,
    angle,
    clamp,
    lerp,
    easeOutQuad,
    shakeScreen,
    saveData,
    loadData,
    updateLeaderboard,
    drawText,
    drawGradientText,
    drawBorder,
    drawCircle,
    drawExplosion,
    drawParticle,
    createParticles,
    updateParticles,
    drawParticles
};