// Horde Survival — прототип на чистом Canvas API

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const levelValueEl = document.getElementById('levelValue');
const xpValueEl = document.getElementById('xpValue');
const xpProgressTextEl = document.getElementById('xpProgressText');
const xpBarFillEl = document.getElementById('xpBarFill');
const levelUpEl = document.getElementById('levelUp');
const upgradeCardsEl = document.getElementById('upgradeCards');
const finalLevelEl = document.getElementById('finalLevel');
const finalXpEl = document.getElementById('finalXp');
const gameOverEl = document.getElementById('gameOver');
const restartBtn = document.getElementById('restartBtn');
const gameTimerEl = document.getElementById('gameTimer');
const hordeAlertEl = document.getElementById('hordeAlert');
const bossHealthBarEl = document.getElementById('bossHealthBar');
const bossHealthFillEl = document.getElementById('bossHealthFill');
const victoryEl = document.getElementById('victory');
const victoryRestartBtn = document.getElementById('victoryRestartBtn');

// --- Константы ---
const GRID_SIZE = 48;
const PLAYER_SIZE = 28;
const PLAYER_SPEED = 220;
const PLAYER_MAX_HP = 100;
const ENEMY_RADIUS = 16;
const ENEMY_SPEED = 95;
const PROJECTILE_RADIUS = 5;
const PROJECTILE_RADIUS_MULTISHOT = PROJECTILE_RADIUS * 0.6;
const PROJECTILE_SPEED = 520;
const MULTISHOT_SPREAD = 0.2;
const MAGNET_SPAWN_MIN = 30;
const MAGNET_SPAWN_MAX = 40;
const MAGNET_ITEM_RADIUS = 18;
const MAGNET_ATTRACT_SPEED = 520;
const XP_MAGNET_PICKUP_DIST = 14;
const XP_ORB_SIZE = 12;
const SHOOT_INTERVAL = 0.5;
// Спавн обычных врагов: раз в секунду, 1–2 моба, плавный рост каждые 2 минуты
const SPAWN_INTERVAL = 1.0;
const SPAWN_GROUP_MIN_BASE = 1;
const SPAWN_GROUP_MAX_BASE = 2;
const MAX_ENEMIES_ON_SCREEN = 700;
const REGULAR_SPAWN_PAUSE_THRESHOLD = 450;
const ENEMY_CULL_BUFFER = 120;
const ENEMY_CULL_PLAYER_DIST = 2800;
const STRONG_ENEMY_SPAWN_CHANCE = 0.3;
const STRONG_ENEMY_LEVEL_UNLOCK = 3;
const STRONG_ENEMY_TIME_UNLOCK = 60;
const HIT_FLASH_MS = 100;
const ENEMY_TYPE_NORMAL = 'normal';
const ENEMY_TYPE_STRONG = 'strong';
const ENEMY_TYPE_HORDE = 'horde';
const ENEMY_TYPE_MINIBOSS = 'miniboss';
const ENEMY_TYPE_BOSS = 'boss';
const STRONG_ENEMY_HP = 3;
const STRONG_RADIUS_MULT = 1.5;
const XP_ORB_LARGE_SIZE = 20;
const PURPLE_XP_VALUE = 3;
const ORDA_INTERVAL = 90;
const ORDA_WARNING_DURATION = 2;
const ORDA_ENEMY_COUNT = 25;
const HORDE_RADIUS = 11;
const HORDE_SPEED = 140;
const MINIBOSS_TIME = 150;
const MINIBOSS_HP = 20;
const MINIBOSS_RADIUS = 22;
const MINIBOSS_CHASE_SMOOTH = 5;
const BOSS_TIME = 300;
const BOSS_HP = 100;
const BOSS_RADIUS = 48;
const BOSS_SPEED = 42;
const DAMAGE_COOLDOWN = 0.6;
const DAMAGE_AMOUNT = 12;
const CAMERA_SMOOTH = 9;
const JOYSTICK_MAX_RADIUS = 70;
const JOYSTICK_DEADZONE = 8;
const CULL_MARGIN = 400;
const SAW_ORBIT_RADIUS = 58;
const SAW_SIZE = 14;
const SAW_ROTATION_SPEED = 2.8;
const MAX_SAWS = 4;
const CHAIN_LIGHTNING_INTERVAL = 2.5;
const CHAIN_LIGHTNING_VISUAL_MS = 100;
const CHAIN_LIGHTNING_MAX_TARGETS = 3;
const CHAIN_LIGHTNING_FIRST_RANGE = 420;
const CHAIN_LIGHTNING_JUMP_RANGE = 220;
const FLAME_LIFETIME = 1.5;
const FLAME_SIZE = 10;
const FLAME_SPAWN_MIN_DIST = 22;
const FORCE_FIELD_RADIUS = 85;
const FORCE_FIELD_KNOCKBACK = 18;
const BOOMERANG_INTERVAL = 2;
const BOOMERANG_SIZE = 24;
const BOOMERANG_SPEED = 380;
const BOOMERANG_OUT_DISTANCE = 275;
const BOOMERANG_RETURN_DIST = 18;

// --- Состояние игры ---
let isPlaying = true;
let isPaused = false;
let player = null;
let camera = null;
let joystick = null;
let enemies = [];
let projectiles = [];
let xpOrbs = [];
let magnetItems = [];
let magnetSpawnTimer = 0;
let nextMagnetSpawnDelay = 35;
let saws = null;
let playerLevel = 0;
let xpProgress = 0;
let xpTotal = 0;
let shootTimer = 0;
let spawnTimer = 0;
let damageCooldown = 0;
let lastTimestamp = 0;
let animId = null;
let pendingLevelUp = false;
let gameTimeElapsed = 0;
let lastTimerDisplaySecond = -1;
let nextOrdaAt = ORDA_INTERVAL;
let hordeWarningUntil = 0;
let miniBossSpawned = false;
let finalBossSpawned = false;
let regularSpawnDisabled = false;
let lightningTimer = 0;
let lightningVisuals = [];
let flamePatches = [];
let boomerangs = [];
let boomerangTimer = 0;

// Пул улучшений для меню level-up
const UPGRADE_POOL = [
    {
        id: 'speed',
        icon: '⚡',
        title: 'Скорость бега',
        desc: '+15% к скорости передвижения',
        cardClass: '',
        canOffer() { return true; },
        apply() {
            player.speedMult *= 1.15;
        }
    },
    {
        id: 'fireRate',
        icon: '🔫',
        title: 'Скорость стрельбы',
        desc: '−15% к перезарядке автоатаки',
        cardClass: '',
        canOffer() { return true; },
        apply() {
            player.shootIntervalMult *= 0.85;
        }
    },
    {
        id: 'saw',
        icon: '⚙',
        title: 'Вращающаяся пила',
        desc: 'Орбитальное оружие вокруг игрока',
        cardClass: 'saw-card',
        canOffer() { return saws.count < MAX_SAWS; },
        apply() {
            if (saws.count < MAX_SAWS) {
                saws.count += 1;
            }
        },
        getDesc() {
            if (saws.count === 0) {
                return 'Появится 1 пила на орбите';
            }
            if (saws.count < MAX_SAWS - 1) {
                return `Пил на орбите: ${saws.count} → ${saws.count + 1}`;
            }
            return `Последняя пила (${MAX_SAWS} макс.)`;
        }
    },
    {
        id: 'multishot',
        icon: '💥',
        title: 'Мульти-выстрел',
        desc: '3 пули веером, но −40% размер каждой пули',
        cardClass: '',
        canOffer() { return !player.hasMultiShot; },
        apply() {
            player.hasMultiShot = true;
        }
    },
    {
        id: 'chainLightning',
        icon: '⚡',
        title: 'Цепная Молния',
        desc: 'Разряд каждые 2.5 с, до 3 врагов в цепи',
        cardClass: 'lightning-card',
        canOffer() { return !player.hasChainLightning; },
        apply() {
            player.hasChainLightning = true;
            lightningTimer = 0;
        }
    },
    {
        id: 'flameTrail',
        icon: '🔥',
        title: 'Огненный След',
        desc: 'Огонь под ногами при движении (1.5 с), убивает врагов',
        cardClass: 'flame-card',
        canOffer() { return !player.hasFlameTrail; },
        apply() {
            player.hasFlameTrail = true;
        }
    },
    {
        id: 'forceField',
        icon: '🛡',
        title: 'Силовое Поле',
        desc: 'Круг вокруг игрока: урон и отброс обычных врагов',
        cardClass: 'force-field-card',
        canOffer() { return !player.hasForceField; },
        apply() {
            player.hasForceField = true;
        }
    },
    {
        id: 'boomerang',
        icon: '🪃',
        title: 'Сквозной Бумеранг',
        desc: 'Раз в 2 с — бумеранг с бесконечным пробитием',
        cardClass: 'boomerang-card',
        canOffer() { return !player.hasBoomerang; },
        apply() {
            player.hasBoomerang = true;
            boomerangTimer = 0;
        }
    }
];

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

// Опыт до следующего уровня: (текущий_уровень + 1) * 10 → 10, 20, 30...
function xpRequiredForNextLevel() {
    return (playerLevel + 1) * 10;
}

function updateHud() {
    const needed = xpRequiredForNextLevel();
    levelValueEl.textContent = String(playerLevel);
    xpValueEl.textContent = String(xpTotal);
    xpProgressTextEl.textContent = `${xpProgress} / ${needed}`;
    xpBarFillEl.style.width = `${Math.min(100, (xpProgress / needed) * 100)}%`;
}

function formatGameTime(totalSeconds) {
    const m = Math.floor(totalSeconds / 60);
    const s = Math.floor(totalSeconds % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function setTimerDisplay(seconds) {
    gameTimerEl.textContent = formatGameTime(seconds);
}

function updateGameTimer(dt) {
    gameTimeElapsed += dt;
    const sec = Math.floor(gameTimeElapsed);
    if (sec !== lastTimerDisplaySecond) {
        lastTimerDisplaySecond = sec;
        setTimerDisplay(sec);
    }
}

function canSpawnStrongEnemies() {
    return playerLevel >= STRONG_ENEMY_LEVEL_UNLOCK
        || gameTimeElapsed >= STRONG_ENEMY_TIME_UNLOCK;
}

function getEnemyRadius(enemy) {
    return enemy.radius;
}

function grantXp(amount) {
    xpTotal += amount;
    xpProgress += amount;
    updateHud();
    tryLevelUp();
}

function createInitialState() {
    player = {
        x: 0,
        y: 0,
        hp: PLAYER_MAX_HP,
        maxHp: PLAYER_MAX_HP,
        moveX: 0,
        moveY: 0,
        speedMult: 1,
        shootIntervalMult: 1,
        hasMultiShot: false,
        hasChainLightning: false,
        hasFlameTrail: false,
        hasForceField: false,
        hasBoomerang: false
    };

    camera = { x: 0, y: 0 };

    joystick = {
        active: false,
        pointerId: null,
        originX: 0,
        originY: 0,
        stickX: 0,
        stickY: 0
    };

    saws = {
        count: 0,
        orbitAngle: 0
    };

    enemies = [];
    projectiles = [];
    xpOrbs = [];
    magnetItems = [];
    magnetSpawnTimer = 0;
    nextMagnetSpawnDelay = MAGNET_SPAWN_MIN + Math.random() * (MAGNET_SPAWN_MAX - MAGNET_SPAWN_MIN);
    playerLevel = 0;
    xpProgress = 0;
    xpTotal = 0;
    shootTimer = 0;
    spawnTimer = 0;
    damageCooldown = 0;
    isPlaying = true;
    isPaused = false;
    pendingLevelUp = false;
    gameTimeElapsed = 0;
    lastTimerDisplaySecond = -1;
    nextOrdaAt = ORDA_INTERVAL;
    hordeWarningUntil = 0;
    miniBossSpawned = false;
    finalBossSpawned = false;
    regularSpawnDisabled = false;
    lightningTimer = 0;
    lightningVisuals = [];
    flamePatches = [];
    boomerangs = [];
    boomerangTimer = 0;
    setTimerDisplay(0);

    updateHud();
    xpValueEl.textContent = '0';
    levelUpEl.classList.remove('visible');
    upgradeCardsEl.innerHTML = '';
    gameOverEl.classList.remove('visible');
    victoryEl.classList.remove('visible');
    hordeAlertEl.classList.remove('visible');
    bossHealthBarEl.classList.remove('visible');
}

function worldToScreen(wx, wy) {
    return {
        x: wx - camera.x + canvas.width * 0.5,
        y: wy - camera.y + canvas.height * 0.5
    };
}

function getEffectiveShootInterval() {
    return SHOOT_INTERVAL * player.shootIntervalMult;
}

function getEffectivePlayerSpeed() {
    return PLAYER_SPEED * player.speedMult;
}

function getProjectileRadius() {
    return player.hasMultiShot ? PROJECTILE_RADIUS_MULTISHOT : PROJECTILE_RADIUS;
}

function snapToGrid(wx, wy) {
    return {
        x: Math.round(wx / GRID_SIZE) * GRID_SIZE,
        y: Math.round(wy / GRID_SIZE) * GRID_SIZE
    };
}

// --- Плавающий джойстик ---
function enemyUsesHitFlash(type) {
    return type === ENEMY_TYPE_STRONG
        || type === ENEMY_TYPE_MINIBOSS
        || type === ENEMY_TYPE_BOSS;
}

function isBasicEnemyType(type) {
    return type === ENEMY_TYPE_NORMAL || type === ENEMY_TYPE_HORDE;
}

function getFinalBoss() {
    for (const e of enemies) {
        if (e.type === ENEMY_TYPE_BOSS) return e;
    }
    return null;
}

function hasEnemyType(type) {
    for (const e of enemies) {
        if (e.type === type) return true;
    }
    return false;
}

function updateBossHealthBarUI() {
    const boss = getFinalBoss();
    if (!boss) {
        bossHealthBarEl.classList.remove('visible');
        return;
    }

    bossHealthBarEl.classList.add('visible');
    const ratio = Math.max(0, boss.hp / boss.maxHp);
    bossHealthFillEl.style.width = `${ratio * 100}%`;
}

function onPointerDown(e) {
    if (!isPlaying || isPaused || joystick.active) return;

    const rect = canvas.getBoundingClientRect();
    joystick.active = true;
    joystick.pointerId = e.pointerId;
    joystick.originX = e.clientX - rect.left;
    joystick.originY = e.clientY - rect.top;
    joystick.stickX = joystick.originX;
    joystick.stickY = joystick.originY;

    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
}

function onPointerMove(e) {
    if (!joystick.active || e.pointerId !== joystick.pointerId) return;

    const rect = canvas.getBoundingClientRect();
    joystick.stickX = e.clientX - rect.left;
    joystick.stickY = e.clientY - rect.top;
    e.preventDefault();
}

function onPointerUp(e) {
    if (!joystick.active || e.pointerId !== joystick.pointerId) return;

    joystick.active = false;
    joystick.pointerId = null;
    player.moveX = 0;
    player.moveY = 0;

    try {
        canvas.releasePointerCapture(e.pointerId);
    } catch (_) { /* уже отпущен */ }
    e.preventDefault();
}

function updateJoystickMovement() {
    if (!joystick.active) {
        player.moveX = 0;
        player.moveY = 0;
        return;
    }

    let dx = joystick.stickX - joystick.originX;
    let dy = joystick.stickY - joystick.originY;
    const dist = Math.hypot(dx, dy);

    if (dist < JOYSTICK_DEADZONE) {
        player.moveX = 0;
        player.moveY = 0;
        return;
    }

    const clamped = Math.min(dist, JOYSTICK_MAX_RADIUS);
    const scale = clamped / dist;
    dx *= scale;
    dy *= scale;

    const len = Math.hypot(dx, dy);
    player.moveX = dx / len;
    player.moveY = dy / len;
}

// --- Камера: плавное следование за игроком ---
function updateCamera(dt) {
    const t = 1 - Math.exp(-CAMERA_SMOOTH * dt);
    camera.x += (player.x - camera.x) * t;
    camera.y += (player.y - camera.y) * t;
}

function drawGrid() {
    const halfW = canvas.width * 0.5;
    const halfH = canvas.height * 0.5;
    const left = camera.x - halfW;
    const top = camera.y - halfH;
    const right = camera.x + halfW;
    const bottom = camera.y + halfH;

    const startX = Math.floor(left / GRID_SIZE) * GRID_SIZE;
    const startY = Math.floor(top / GRID_SIZE) * GRID_SIZE;

    ctx.strokeStyle = '#1e1e2e';
    ctx.lineWidth = 1;

    for (let wx = startX; wx <= right + GRID_SIZE; wx += GRID_SIZE) {
        const sx = worldToScreen(wx, 0).x;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, canvas.height);
        ctx.stroke();
    }

    for (let wy = startY; wy <= bottom + GRID_SIZE; wy += GRID_SIZE) {
        const sy = worldToScreen(0, wy).y;
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(canvas.width, sy);
        ctx.stroke();
    }
}

function drawJoystick() {
    if (!joystick.active) return;

    const knobR = 22;

    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(joystick.originX, joystick.originY, JOYSTICK_MAX_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    let kx = joystick.stickX;
    let ky = joystick.stickY;
    const dx = kx - joystick.originX;
    const dy = ky - joystick.originY;
    const dist = Math.hypot(dx, dy);
    if (dist > JOYSTICK_MAX_RADIUS) {
        kx = joystick.originX + (dx / dist) * JOYSTICK_MAX_RADIUS;
        ky = joystick.originY + (dy / dist) * JOYSTICK_MAX_RADIUS;
    }

    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(kx, ky, knobR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

// --- Вращающиеся пилы (орбитальное оружие) ---
function getSawWorldPositions() {
    const positions = [];
    if (saws.count <= 0) return positions;

    const step = (Math.PI * 2) / saws.count;

    for (let i = 0; i < saws.count; i++) {
        // Угол i-й пилы: общий поворот орбиты + равномерный шаг по кругу (360°/N)
        const angle = saws.orbitAngle + step * i;
        // Позиция на окружности: x = cx + R·cos(θ), y = cy + R·sin(θ)
        positions.push({
            x: player.x + Math.cos(angle) * SAW_ORBIT_RADIUS,
            y: player.y + Math.sin(angle) * SAW_ORBIT_RADIUS,
            angle
        });
    }
    return positions;
}

function drawSaws() {
    if (saws.count <= 0) return;

    const half = SAW_SIZE * 0.5;
    const positions = getSawWorldPositions();

    for (let i = 0; i < positions.length; i++) {
        const { x: sx, y: sy } = worldToScreen(positions[i].x, positions[i].y);
        const isOrange = i % 2 === 0;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(positions[i].angle);

        ctx.fillStyle = isOrange ? '#ff8c32' : '#44aaff';
        ctx.fillRect(-half, -half, SAW_SIZE, SAW_SIZE);
        ctx.strokeStyle = isOrange ? '#cc6a20' : '#2a7acc';
        ctx.lineWidth = 2;
        ctx.strokeRect(-half, -half, SAW_SIZE, SAW_SIZE);
        ctx.restore();
    }
}

function updateSaws(dt) {
    if (saws.count <= 0) return;

    saws.orbitAngle += SAW_ROTATION_SPEED * dt;

    const positions = getSawWorldPositions();
    const sawHalf = SAW_SIZE * 0.5;
    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        const hitDist = getEnemyRadius(e) + sawHalf;

        for (const sp of positions) {
            if (distSq(sp.x, sp.y, e.x, e.y) < hitDist * hitDist) {
                damageEnemy(i);
                break;
            }
        }
    }
}

function drawPlayer() {
    const { x: sx, y: sy } = worldToScreen(player.x, player.y);
    const half = PLAYER_SIZE * 0.5;

    const barW = PLAYER_SIZE + 8;
    const barH = 6;
    const barX = sx - barW * 0.5;
    const barY = sy - half - 14;

    ctx.fillStyle = '#330000';
    ctx.fillRect(barX, barY, barW, barH);

    const hpRatio = Math.max(0, player.hp / player.maxHp);
    ctx.fillStyle = '#ff3333';
    ctx.fillRect(barX, barY, barW * hpRatio, barH);

    ctx.strokeStyle = '#550000';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barW, barH);

    ctx.fillStyle = '#3dcc5c';
    ctx.fillRect(sx - half, sy - half, PLAYER_SIZE, PLAYER_SIZE);
    ctx.strokeStyle = '#2a9e44';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx - half, sy - half, PLAYER_SIZE, PLAYER_SIZE);
}

function drawEnemies() {
    const now = performance.now();

    for (const e of enemies) {
        const { x: sx, y: sy } = worldToScreen(e.x, e.y);
        const r = getEnemyRadius(e);
        const isFlashing = enemyUsesHitFlash(e.type) && now < e.hitFlashUntil;

        if (isFlashing) {
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#dddddd';
        } else if (e.type === ENEMY_TYPE_BOSS) {
            ctx.fillStyle = '#0a0a0a';
            ctx.strokeStyle = '#ff2222';
            ctx.lineWidth = 4;
        } else if (e.type === ENEMY_TYPE_MINIBOSS) {
            ctx.fillStyle = '#1a2d6b';
            ctx.strokeStyle = '#0f1a45';
            ctx.lineWidth = 2;
        } else if (e.type === ENEMY_TYPE_HORDE) {
            ctx.fillStyle = '#44cc55';
            ctx.strokeStyle = '#2a8838';
            ctx.lineWidth = 2;
        } else if (e.type === ENEMY_TYPE_STRONG) {
            ctx.fillStyle = '#6b1535';
            ctx.strokeStyle = '#4a0a24';
            ctx.lineWidth = 2;
        } else {
            ctx.fillStyle = '#e03333';
            ctx.strokeStyle = '#a02020';
            ctx.lineWidth = 2;
        }

        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }
}

function drawProjectiles() {
    ctx.fillStyle = '#ffdd33';
    for (const p of projectiles) {
        const { x: sx, y: sy } = worldToScreen(p.x, p.y);
        const r = p.radius;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawXpOrbs() {
    for (const orb of xpOrbs) {
        const size = orb.large ? XP_ORB_LARGE_SIZE : XP_ORB_SIZE;
        const half = size * 0.5;
        const { x: sx, y: sy } = worldToScreen(orb.x, orb.y);

        ctx.fillStyle = orb.large ? '#b44aff' : '#4488ff';
        ctx.fillRect(sx - half, sy - half, size, size);

        if (orb.large) {
            ctx.strokeStyle = '#7a2eb8';
            ctx.lineWidth = 2;
            ctx.strokeRect(sx - half, sy - half, size, size);
        }
    }
}

function drawMagnetItems() {
    for (const item of magnetItems) {
        const { x: sx, y: sy } = worldToScreen(item.x, item.y);
        const pulse = 0.82 + Math.sin(item.pulsePhase) * 0.18;
        const r = MAGNET_ITEM_RADIUS * pulse;

        ctx.save();
        ctx.globalAlpha = 0.45 + Math.sin(item.pulsePhase) * 0.3;
        ctx.fillStyle = '#f0e8ff';
        ctx.strokeStyle = '#c44aff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.globalAlpha = 0.35 + Math.sin(item.pulsePhase * 1.4) * 0.2;
        ctx.fillStyle = '#b44aff';
        ctx.fillRect(sx - 6, sy - 6, 12, 12);
        ctx.restore();
    }
}

function createEnemy(x, y, type) {
    const cfg = {
        [ENEMY_TYPE_NORMAL]: { hp: 1, radius: ENEMY_RADIUS, speed: ENEMY_SPEED },
        [ENEMY_TYPE_STRONG]: { hp: STRONG_ENEMY_HP, radius: ENEMY_RADIUS * STRONG_RADIUS_MULT, speed: ENEMY_SPEED },
        [ENEMY_TYPE_HORDE]: { hp: 1, radius: HORDE_RADIUS, speed: HORDE_SPEED },
        [ENEMY_TYPE_MINIBOSS]: { hp: MINIBOSS_HP, radius: MINIBOSS_RADIUS, speed: ENEMY_SPEED },
        [ENEMY_TYPE_BOSS]: { hp: BOSS_HP, radius: BOSS_RADIUS, speed: BOSS_SPEED }
    }[type] || { hp: 1, radius: ENEMY_RADIUS, speed: ENEMY_SPEED };

    return {
        x,
        y,
        type,
        hp: cfg.hp,
        maxHp: cfg.hp,
        radius: cfg.radius,
        speed: cfg.speed,
        hitFlashUntil: 0,
        wasInForceField: false
    };
}

function getRingSpawnDistance() {
    const halfW = canvas.width * 0.5;
    const halfH = canvas.height * 0.5;
    return Math.hypot(halfW, halfH) + 90;
}

// Размер группы: база 1–2, +1 к min и max за каждые 2 полные минуты таймера
function getSpawnGroupSize() {
    const twoMinuteTiers = Math.floor(gameTimeElapsed / 120);
    const minCount = SPAWN_GROUP_MIN_BASE + twoMinuteTiers;
    const maxCount = SPAWN_GROUP_MAX_BASE + twoMinuteTiers;
    return minCount + Math.floor(Math.random() * (maxCount - minCount + 1));
}

function spawnEnemyAtRing() {
    const minDist = getRingSpawnDistance();
    const angle = Math.random() * Math.PI * 2;
    const x = player.x + Math.cos(angle) * minDist;
    const y = player.y + Math.sin(angle) * minDist;

    const rollStrong = canSpawnStrongEnemies() && Math.random() < STRONG_ENEMY_SPAWN_CHANCE;
    const type = rollStrong ? ENEMY_TYPE_STRONG : ENEMY_TYPE_NORMAL;
    enemies.push(createEnemy(x, y, type));
}

function isRegularSpawnPaused() {
    return enemies.length > REGULAR_SPAWN_PAUSE_THRESHOLD;
}

function spawnEnemyWave() {
    if (regularSpawnDisabled || isRegularSpawnPaused()) return;

    const room = MAX_ENEMIES_ON_SCREEN - enemies.length;
    if (room <= 0) return;

    let count = getSpawnGroupSize();
    count = Math.min(count, room);

    for (let i = 0; i < count; i++) {
        spawnEnemyAtRing();
    }
}

function shouldCullEnemy(e) {
    if (e.type === ENEMY_TYPE_BOSS || e.type === ENEMY_TYPE_MINIBOSS) {
        return false;
    }

    // Орда спавнится кольцом за краем экрана — не удаляем по «вне камеры»
    if (e.type === ENEMY_TYPE_HORDE) {
        return distSq(e.x, e.y, player.x, player.y)
            > ENEMY_CULL_PLAYER_DIST * ENEMY_CULL_PLAYER_DIST;
    }

    const halfW = canvas.width * 0.5 + ENEMY_CULL_BUFFER;
    const halfH = canvas.height * 0.5 + ENEMY_CULL_BUFFER;
    const offCamera = Math.abs(e.x - camera.x) > halfW || Math.abs(e.y - camera.y) > halfH;
    const farFromPlayer = distSq(e.x, e.y, player.x, player.y)
        > ENEMY_CULL_PLAYER_DIST * ENEMY_CULL_PLAYER_DIST;

    // Удаляем только если и вне камеры, и далеко от игрока (отстали)
    return offCamera && farFromPlayer;
}

// Кольцо орды: равномерно 25 точек на окружности чуть за видимостью
function getHordeRingDistance() {
    const halfW = canvas.width * 0.5;
    const halfH = canvas.height * 0.5;
    return Math.hypot(halfW, halfH) + 50;
}

// Орда всегда добавляет 25 мобов — без проверки MAX_ENEMIES_ON_SCREEN
function spawnHordeRing() {
    const ringDist = getHordeRingDistance();

    for (let i = 0; i < ORDA_ENEMY_COUNT; i++) {
        const angle = (Math.PI * 2 * i) / ORDA_ENEMY_COUNT;
        const x = player.x + Math.cos(angle) * ringDist;
        const y = player.y + Math.sin(angle) * ringDist;
        enemies.push(createEnemy(x, y, ENEMY_TYPE_HORDE));
    }
}

function spawnMiniBoss() {
    if (hasEnemyType(ENEMY_TYPE_MINIBOSS)) return;

    const ringDist = getRingSpawnDistance();
    const angle = Math.random() * Math.PI * 2;
    enemies.push(createEnemy(
        player.x + Math.cos(angle) * ringDist,
        player.y + Math.sin(angle) * ringDist,
        ENEMY_TYPE_MINIBOSS
    ));
}

function spawnFinalBoss() {
    if (hasEnemyType(ENEMY_TYPE_BOSS)) return;

    const ringDist = getRingSpawnDistance() * 0.85;
    enemies.push(createEnemy(player.x, player.y - ringDist, ENEMY_TYPE_BOSS));
}

function triggerOrda() {
    hordeWarningUntil = gameTimeElapsed + ORDA_WARNING_DURATION;
    hordeAlertEl.classList.add('visible');
    spawnHordeRing();
}

// Орда: один раз при пересечении отметки 90 с, 180 с… (не каждый кадр, пока видна надпись)
function tryTriggerOrda(dt) {
    const prevTime = gameTimeElapsed - dt;

    if (prevTime < nextOrdaAt && gameTimeElapsed >= nextOrdaAt) {
        triggerOrda();
        nextOrdaAt += ORDA_INTERVAL;
    }
}

function createXpOrb(x, y, value, large) {
    return { x, y, value, large, magnetized: false };
}

function spawnXpDrop(x, y, type) {
    if (type === ENEMY_TYPE_STRONG) {
        xpOrbs.push(createXpOrb(x, y, PURPLE_XP_VALUE, true));
        return;
    }

    xpOrbs.push(createXpOrb(x, y, 1, false));
}

function spawnMiniBossDrops(x, y) {
    const spread = 28;
    for (let i = 0; i < 3; i++) {
        const angle = (Math.PI * 2 * i) / 3;
        xpOrbs.push(createXpOrb(
            x + Math.cos(angle) * spread,
            y + Math.sin(angle) * spread,
            PURPLE_XP_VALUE,
            true
        ));
    }
}

function spawnMagnetItem() {
    if (magnetItems.length > 0) return;

    const halfW = canvas.width * 0.5;
    const halfH = canvas.height * 0.5;
    const minR = Math.min(halfW, halfH) * 0.35;
    const maxR = Math.hypot(halfW, halfH) + GRID_SIZE;
    const dist = minR + Math.random() * (maxR - minR);
    const angle = Math.random() * Math.PI * 2;
    const pos = snapToGrid(
        player.x + Math.cos(angle) * dist,
        player.y + Math.sin(angle) * dist
    );

    magnetItems.push({ x: pos.x, y: pos.y, pulsePhase: 0 });
}

function activateMagnetEffect() {
    for (const orb of xpOrbs) {
        orb.magnetized = true;
    }
}

function updateMagnetItems(dt) {
    magnetSpawnTimer += dt;
    if (magnetSpawnTimer >= nextMagnetSpawnDelay) {
        magnetSpawnTimer = 0;
        nextMagnetSpawnDelay = MAGNET_SPAWN_MIN + Math.random() * (MAGNET_SPAWN_MAX - MAGNET_SPAWN_MIN);
        spawnMagnetItem();
    }

    for (let i = magnetItems.length - 1; i >= 0; i--) {
        const item = magnetItems[i];
        item.pulsePhase += dt * 6;

        const pickupDist = MAGNET_ITEM_RADIUS + playerHalfSize();
        if (distSq(item.x, item.y, player.x, player.y) < pickupDist * pickupDist) {
            magnetItems.splice(i, 1);
            activateMagnetEffect();
        }
    }
}

function onEnemyKilled(enemy) {
    const { x, y, type } = enemy;

    if (type === ENEMY_TYPE_BOSS) {
        triggerVictory();
        return;
    }

    if (type === ENEMY_TYPE_MINIBOSS) {
        spawnMiniBossDrops(x, y);
        return;
    }

    spawnXpDrop(x, y, type);
}

// Урон по врагу; боссы и мини-босс — белая вспышка при живом HP
function damageEnemy(index) {
    const e = enemies[index];
    e.hp -= 1;

    if (e.hp > 0) {
        if (enemyUsesHitFlash(e.type)) {
            e.hitFlashUntil = performance.now() + HIT_FLASH_MS;
        }
        return;
    }

    const killed = enemies.splice(index, 1)[0];
    onEnemyKilled(killed);
}

function findNearestEnemy() {
    const result = findNearestEnemyToPoint(player.x, player.y, [], Infinity);
    return result ? result.enemy : null;
}

function findNearestEnemyToPoint(px, py, excludeIndices, maxRange) {
    const maxRangeSq = maxRange * maxRange;
    let bestIndex = -1;
    let bestDistSq = Infinity;

    for (let i = 0; i < enemies.length; i++) {
        if (excludeIndices.includes(i)) continue;

        const dSq = distSq(px, py, enemies[i].x, enemies[i].y);
        if (dSq <= maxRangeSq && dSq < bestDistSq) {
            bestDistSq = dSq;
            bestIndex = i;
        }
    }

    if (bestIndex < 0) return null;
    return { index: bestIndex, enemy: enemies[bestIndex] };
}

function castChainLightning() {
    if (!player.hasChainLightning || enemies.length === 0) return;

    const hitIndices = [];
    const segments = [];
    let fromX = player.x;
    let fromY = player.y;

    for (let hop = 0; hop < CHAIN_LIGHTNING_MAX_TARGETS; hop++) {
        const maxRange = hop === 0 ? CHAIN_LIGHTNING_FIRST_RANGE : CHAIN_LIGHTNING_JUMP_RANGE;
        const next = findNearestEnemyToPoint(fromX, fromY, hitIndices, maxRange);
        if (!next) break;

        hitIndices.push(next.index);
        segments.push({
            x1: fromX,
            y1: fromY,
            x2: next.enemy.x,
            y2: next.enemy.y
        });
        fromX = next.enemy.x;
        fromY = next.enemy.y;
    }

    if (hitIndices.length === 0) return;

    lightningVisuals.push({
        segments,
        expiresAt: performance.now() + CHAIN_LIGHTNING_VISUAL_MS
    });

    const sorted = hitIndices.slice().sort((a, b) => b - a);
    for (const idx of sorted) {
        damageEnemy(idx);
    }
}

function updateChainLightning(dt) {
    if (!player.hasChainLightning) return;

    lightningTimer += dt;
    if (lightningTimer >= CHAIN_LIGHTNING_INTERVAL) {
        lightningTimer = 0;
        castChainLightning();
    }

    const now = performance.now();
    lightningVisuals = lightningVisuals.filter((bolt) => bolt.expiresAt > now);
}

function spawnFlamePatch(x, y) {
    if (flamePatches.length > 0) {
        const last = flamePatches[flamePatches.length - 1];
        if (distSq(last.x, last.y, x, y) < FLAME_SPAWN_MIN_DIST * FLAME_SPAWN_MIN_DIST) {
            return;
        }
    }

    flamePatches.push({
        x,
        y,
        expiresAt: gameTimeElapsed + FLAME_LIFETIME
    });
}

function updateFlamePatches() {
    for (let i = flamePatches.length - 1; i >= 0; i--) {
        if (gameTimeElapsed >= flamePatches[i].expiresAt) {
            flamePatches.splice(i, 1);
        }
    }

    const flameHalf = FLAME_SIZE * 0.5;

    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];

        for (const flame of flamePatches) {
            const hitDist = getEnemyRadius(e) + flameHalf;
            if (distSq(e.x, e.y, flame.x, flame.y) < hitDist * hitDist) {
                while (i < enemies.length && enemies[i].hp > 0) {
                    damageEnemy(i);
                }
                break;
            }
        }
    }
}

function drawFlamePatches() {
    const half = FLAME_SIZE * 0.5;

    for (const flame of flamePatches) {
        const lifeLeft = flame.expiresAt - gameTimeElapsed;
        const alpha = Math.min(1, lifeLeft / FLAME_LIFETIME);
        const { x: sx, y: sy } = worldToScreen(flame.x, flame.y);

        ctx.save();
        ctx.globalAlpha = 0.55 + alpha * 0.45;
        ctx.fillStyle = '#ff7722';
        ctx.fillRect(sx - half, sy - half, FLAME_SIZE, FLAME_SIZE);
        ctx.strokeStyle = '#cc4400';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx - half, sy - half, FLAME_SIZE, FLAME_SIZE);
        ctx.restore();
    }
}

function drawLightningVisuals() {
    const now = performance.now();

    for (const bolt of lightningVisuals) {
        if (now >= bolt.expiresAt) continue;

        ctx.save();
        ctx.lineCap = 'round';
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 10;

        for (const seg of bolt.segments) {
            const a = worldToScreen(seg.x1, seg.y1);
            const b = worldToScreen(seg.x2, seg.y2);

            ctx.strokeStyle = '#d8f4ff';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();

            ctx.strokeStyle = '#4da6ff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
        }

        ctx.restore();
    }

    ctx.shadowBlur = 0;
}

function shootAt(target) {
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.001) return;

    const baseAngle = Math.atan2(dy, dx);
    const radius = getProjectileRadius();
    const angles = player.hasMultiShot
        ? [baseAngle - MULTISHOT_SPREAD, baseAngle, baseAngle + MULTISHOT_SPREAD]
        : [baseAngle];

    for (const angle of angles) {
        projectiles.push({
            x: player.x,
            y: player.y,
            vx: Math.cos(angle) * PROJECTILE_SPEED,
            vy: Math.sin(angle) * PROJECTILE_SPEED,
            radius
        });
    }
}

function distSq(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return dx * dx + dy * dy;
}

function playerHalfSize() {
    return PLAYER_SIZE * 0.5;
}

function updatePlayer(dt) {
    const speed = getEffectivePlayerSpeed();
    const isMoving = player.moveX !== 0 || player.moveY !== 0;

    player.x += player.moveX * speed * dt;
    player.y += player.moveY * speed * dt;

    if (player.hasFlameTrail && isMoving) {
        spawnFlamePatch(player.x, player.y);
    }
}

// Силовое поле: при входе в круг — урон и отброс от центра игрока
function updateForceField() {
    if (!player.hasForceField) return;

    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (!isBasicEnemyType(e.type)) continue;

        const dist = Math.hypot(e.x - player.x, e.y - player.y);
        const inside = dist < FORCE_FIELD_RADIUS;

        if (inside && !e.wasInForceField) {
            if (dist > 0.001) {
                const nx = (e.x - player.x) / dist;
                const ny = (e.y - player.y) / dist;
                e.x += nx * FORCE_FIELD_KNOCKBACK;
                e.y += ny * FORCE_FIELD_KNOCKBACK;
            }
            damageEnemy(i);
        }

        e.wasInForceField = inside;
    }
}

function drawForceField() {
    if (!player.hasForceField) return;

    const { x: sx, y: sy } = worldToScreen(player.x, player.y);

    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, FORCE_FIELD_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(100, 160, 255, 0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(140, 200, 255, 0.42)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
}

function throwBoomerang() {
    let dirX = player.moveX;
    let dirY = player.moveY;

    if (dirX === 0 && dirY === 0) {
        const target = findNearestEnemy();
        if (target) {
            dirX = target.x - player.x;
            dirY = target.y - player.y;
        } else {
            dirX = 1;
            dirY = 0;
        }
    }

    const len = Math.hypot(dirX, dirY);
    dirX /= len;
    dirY /= len;

    boomerangs.push({
        x: player.x,
        y: player.y,
        dirX,
        dirY,
        phase: 'out',
        distanceTraveled: 0,
        rotation: 0,
        hitThisLeg: new Set()
    });
}

function boomerangHitsEnemy(b, enemyIndex) {
    if (b.hitThisLeg.has(enemyIndex)) return;

    const e = enemies[enemyIndex];
    if (!e) return;

    const half = BOOMERANG_SIZE * 0.5;
    const hitDist = getEnemyRadius(e) + half;
    if (distSq(b.x, b.y, e.x, e.y) >= hitDist * hitDist) return;

    b.hitThisLeg.add(enemyIndex);
    damageEnemy(enemyIndex);
}

function updateBoomerangs(dt) {
    for (let i = boomerangs.length - 1; i >= 0; i--) {
        const b = boomerangs[i];
        b.rotation += dt * 9;

        if (b.phase === 'out') {
            const step = BOOMERANG_SPEED * dt;
            b.x += b.dirX * step;
            b.y += b.dirY * step;
            b.distanceTraveled += step;

            if (b.distanceTraveled >= BOOMERANG_OUT_DISTANCE) {
                b.phase = 'return';
                b.hitThisLeg = new Set();
            }
        } else {
            const dx = player.x - b.x;
            const dy = player.y - b.y;
            const dist = Math.hypot(dx, dy);

            if (dist < BOOMERANG_RETURN_DIST) {
                boomerangs.splice(i, 1);
                continue;
            }

            const step = BOOMERANG_SPEED * dt;
            b.x += (dx / dist) * step;
            b.y += (dy / dist) * step;
        }

        for (let j = enemies.length - 1; j >= 0; j--) {
            boomerangHitsEnemy(b, j);
        }
    }
}

function updateBoomerangWeapon(dt) {
    if (!player.hasBoomerang) return;

    boomerangTimer += dt;
    if (boomerangTimer >= BOOMERANG_INTERVAL) {
        boomerangTimer = 0;
        throwBoomerang();
    }

    updateBoomerangs(dt);
}

function drawBoomerangs() {
    const half = BOOMERANG_SIZE * 0.5;

    for (const b of boomerangs) {
        const { x: sx, y: sy } = worldToScreen(b.x, b.y);

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(b.rotation);
        ctx.fillStyle = '#8a9098';
        ctx.fillRect(-half, -half, BOOMERANG_SIZE, BOOMERANG_SIZE);
        ctx.strokeStyle = '#5a6068';
        ctx.lineWidth = 2;
        ctx.strokeRect(-half, -half, BOOMERANG_SIZE, BOOMERANG_SIZE);
        ctx.restore();
    }
}

function updateEnemyMovement(e, dt) {
    if (e.type === ENEMY_TYPE_MINIBOSS) {
        const t = 1 - Math.exp(-MINIBOSS_CHASE_SMOOTH * dt);
        e.x += (player.x - e.x) * t;
        e.y += (player.y - e.y) * t;
        return;
    }

    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const len = Math.hypot(dx, dy);
    if (len > 0.001) {
        e.x += (dx / len) * e.speed * dt;
        e.y += (dy / len) * e.speed * dt;
    }
}

function updateEnemies(dt) {
    updateForceField();

    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        updateEnemyMovement(e, dt);

        const hitDist = getEnemyRadius(e) + playerHalfSize();
        if (distSq(e.x, e.y, player.x, player.y) < hitDist * hitDist) {
            if (damageCooldown <= 0) {
                player.hp -= DAMAGE_AMOUNT;
                damageCooldown = DAMAGE_COOLDOWN;
                if (player.hp <= 0) {
                    player.hp = 0;
                    triggerGameOver();
                }
            }
        }

        if (shouldCullEnemy(e)) {
            enemies.splice(i, 1);
        }
    }
}

function updateProjectiles(dt) {
    const halfW = canvas.width * 0.5 + CULL_MARGIN;
    const halfH = canvas.height * 0.5 + CULL_MARGIN;

    for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        let hit = false;
        for (let j = enemies.length - 1; j >= 0; j--) {
            const e = enemies[j];
            const hitDist = getEnemyRadius(e) + p.radius;
            if (distSq(p.x, p.y, e.x, e.y) < hitDist * hitDist) {
                damageEnemy(j);
                hit = true;
                break;
            }
        }

        if (hit) {
            projectiles.splice(i, 1);
            continue;
        }

        if (Math.abs(p.x - camera.x) > halfW || Math.abs(p.y - camera.y) > halfH) {
            projectiles.splice(i, 1);
        }
    }
}

function tryPickupOrb(orb, index) {
    const orbSize = orb.large ? XP_ORB_LARGE_SIZE : XP_ORB_SIZE;
    const pickupDist = playerHalfSize() + orbSize * 0.5;

    if (distSq(orb.x, orb.y, player.x, player.y) < pickupDist * pickupDist) {
        xpOrbs.splice(index, 1);
        grantXp(orb.value);
        return true;
    }
    return false;
}

function updateXpOrbs(dt) {
    for (let i = xpOrbs.length - 1; i >= 0; i--) {
        const orb = xpOrbs[i];

        if (orb.magnetized) {
            const dx = player.x - orb.x;
            const dy = player.y - orb.y;
            const len = Math.hypot(dx, dy);

            if (len > 0.001) {
                orb.x += (dx / len) * MAGNET_ATTRACT_SPEED * dt;
                orb.y += (dy / len) * MAGNET_ATTRACT_SPEED * dt;
            }

            if (tryPickupOrb(orb, i)) continue;

            if (len < XP_MAGNET_PICKUP_DIST) {
                xpOrbs.splice(i, 1);
                grantXp(orb.value);
            }
            continue;
        }

        tryPickupOrb(orb, i);
    }
}

function tryLevelUp() {
    if (isPaused || pendingLevelUp) return;

    const needed = xpRequiredForNextLevel();
    if (xpProgress < needed) return;

    xpProgress -= needed;
    playerLevel += 1;
    updateHud();
    openLevelUpMenu();
}

function pickRandomUpgrades(count) {
    const available = UPGRADE_POOL.filter((u) => u.canOffer());
    const picks = [];
    const pool = available.slice();

    while (picks.length < count && pool.length > 0) {
        const idx = Math.floor(Math.random() * pool.length);
        picks.push(pool[idx]);
        pool.splice(idx, 1);
    }

    return picks;
}

function openLevelUpMenu() {
    isPaused = true;
    pendingLevelUp = true;
    joystick.active = false;
    player.moveX = 0;
    player.moveY = 0;

    const choices = pickRandomUpgrades(3);
    upgradeCardsEl.innerHTML = '';

    for (const upgrade of choices) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `upgrade-card ${upgrade.cardClass}`.trim();
        const desc = upgrade.getDesc ? upgrade.getDesc() : upgrade.desc;
        card.innerHTML = `
            <div class="card-icon">${upgrade.icon}</div>
            <h3>${upgrade.title}</h3>
            <p>${desc}</p>
        `;
        card.addEventListener('click', () => selectUpgrade(upgrade));
        upgradeCardsEl.appendChild(card);
    }

    levelUpEl.classList.add('visible');
}

function selectUpgrade(upgrade) {
    upgrade.apply();
    levelUpEl.classList.remove('visible');
    upgradeCardsEl.innerHTML = '';
    isPaused = false;
    pendingLevelUp = false;

    updateHud();

    // Если за один забег накопили опыт на несколько уровней — показываем меню снова
    tryLevelUp();
}

function updateHordeWarning() {
    if (hordeWarningUntil > 0 && gameTimeElapsed >= hordeWarningUntil) {
        hordeWarningUntil = 0;
        hordeAlertEl.classList.remove('visible');
    }
}

function updateWaveEvents(dt) {
    tryTriggerOrda(dt);

    if (!miniBossSpawned && gameTimeElapsed >= MINIBOSS_TIME) {
        miniBossSpawned = true;
        spawnMiniBoss();
    }

    if (!finalBossSpawned && gameTimeElapsed >= BOSS_TIME) {
        finalBossSpawned = true;
        regularSpawnDisabled = true;
        spawnFinalBoss();
    }
}

function updateCombat(dt) {
    shootTimer += dt;
    if (shootTimer >= getEffectiveShootInterval()) {
        shootTimer = 0;
        const target = findNearestEnemy();
        if (target) shootAt(target);
    }

    if (!regularSpawnDisabled && !isRegularSpawnPaused()) {
        spawnTimer += dt;
        if (spawnTimer >= SPAWN_INTERVAL) {
            spawnTimer = 0;
            spawnEnemyWave();
        }
    }

    if (damageCooldown > 0) {
        damageCooldown -= dt;
    }
}

function triggerVictory() {
    isPlaying = false;
    isPaused = false;
    joystick.active = false;
    player.moveX = 0;
    player.moveY = 0;
    levelUpEl.classList.remove('visible');
    hordeAlertEl.classList.remove('visible');
    bossHealthBarEl.classList.remove('visible');
    victoryEl.classList.add('visible');
}

function triggerGameOver() {
    isPlaying = false;
    isPaused = false;
    joystick.active = false;
    player.moveX = 0;
    player.moveY = 0;
    finalLevelEl.textContent = String(playerLevel);
    finalXpEl.textContent = String(xpTotal);
    levelUpEl.classList.remove('visible');
    hordeAlertEl.classList.remove('visible');
    bossHealthBarEl.classList.remove('visible');
    victoryEl.classList.remove('visible');
    gameOverEl.classList.add('visible');
}

function update(dt) {
    if (!isPlaying || isPaused) return;

    updateGameTimer(dt);
    updateWaveEvents(dt);
    updateHordeWarning();
    updateJoystickMovement();
    updatePlayer(dt);
    updateCamera(dt);
    updateSaws(dt);
    updateChainLightning(dt);
    updateBoomerangWeapon(dt);
    updateCombat(dt);
    updateEnemies(dt);
    updateFlamePatches();
    updateProjectiles(dt);
    updateMagnetItems(dt);
    updateXpOrbs(dt);
}

function render() {
    ctx.fillStyle = '#12121c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawGrid();
    drawFlamePatches();
    drawXpOrbs();
    drawMagnetItems();
    drawEnemies();
    drawLightningVisuals();
    drawForceField();
    drawSaws();
    drawBoomerangs();
    drawProjectiles();
    drawPlayer();
    drawJoystick();

    if (isPlaying) {
        updateBossHealthBarUI();
    }
}

function gameLoop(timestamp) {
    const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
    lastTimestamp = timestamp;

    update(dt);
    render();

    animId = requestAnimationFrame(gameLoop);
}

function startGame() {
    createInitialState();
    resizeCanvas();
    lastTimestamp = performance.now();
    if (animId) cancelAnimationFrame(animId);
    animId = requestAnimationFrame(gameLoop);
}

window.addEventListener('resize', resizeCanvas);

canvas.addEventListener('pointerdown', onPointerDown);
canvas.addEventListener('pointermove', onPointerMove);
canvas.addEventListener('pointerup', onPointerUp);
canvas.addEventListener('pointercancel', onPointerUp);

restartBtn.addEventListener('click', startGame);
victoryRestartBtn.addEventListener('click', startGame);

startGame();
