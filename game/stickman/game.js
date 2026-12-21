const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const deathEl = document.getElementById('deathCount');
const fsBtn = document.getElementById('fsBtn');

// Fullscreen API Logic
fsBtn.addEventListener('click', () => {
    const elem = document.documentElement;
    if (!document.fullscreenElement) {
        if (elem.requestFullscreen) elem.requestFullscreen();
        else if (elem.webkitRequestFullscreen) elem.webkitRequestFullscreen();
        
        // Android / Chrome များတွင် Screen ကို Landscape အဖြစ် Lock ခတ်ပေးခြင်း
        if (screen.orientation && screen.orientation.lock) {
            screen.orientation.lock('landscape').catch(() => {});
        }
    } else {
        if (document.exitFullscreen) document.exitFullscreen();
    }
});
let deaths = 0;
let currentLevel = 1;
const MAX_LEVEL = 15;
let gameOver = false;
let gameWon = false;

// ⚡ Dynamic Difficulty Adjustments (Speed & Mechanics)
const player = {
    x: 30, y: 200, width: 18, height: 18, // Player Size ပိုသေးသွား၍ Dodge ရန် တိကျမှု ပိုလိုမည်
    dx: 0, dy: 0, speed: 4.5, jumpForce: 10.5,
    gravity: 0.55, isGrounded: false
};

const keys = { left: false, right: false };

// 💀 15 EXTREME TROLL & HARDCORE LEVELS (2X HARDER)
const levels = {
    1: { // Fast Trap & Smaller Fake Ground
        traps: [
            { x: 130, y: 240, w: 70, h: 60, type: 'fakeGround' },
            { x: 280, y: 0, w: 30, h: 30, type: 'fallingSpike', speed: 18 }
        ], goal: { x: 550, y: 195, w: 25, h: 45 }
    },
    2: { // Double Invisible Spikes with Narrow Gap
        traps: [
            { x: 150, y: 200, w: 30, h: 40, type: 'hiddenSpike' },
            { x: 280, y: 200, w: 30, h: 40, type: 'hiddenSpike' },
            { x: 410, y: 0, w: 30, h: 30, type: 'fallingSpike', speed: 18 }
        ], goal: { x: 550, y: 195, w: 25, h: 45 }
    },
    3: { // Super-Fast Chaser Trap
        traps: [
            { x: 520, y: 215, w: 25, h: 25, type: 'chaserSpike', speed: 11 },
            { x: 200, y: 240, w: 80, h: 60, type: 'fakeGround' }
        ], goal: { x: 550, y: 195, w: 25, h: 45 }
    },
    4: { // Instant Crushing Ceiling + Hidden Trap
        traps: [
            { x: 100, y: 0, w: 250, h: 20, type: 'fallingRoof', speed: 13 },
            { x: 420, y: 200, w: 30, h: 40, type: 'hiddenSpike' }
        ], goal: { x: 550, y: 195, w: 25, h: 45 }
    },
    5: { // Reverse Controls + Massive Pit
        reverse: true,
        traps: [
            { x: 150, y: 240, w: 120, h: 60, type: 'fakeGround' },
            { x: 380, y: 0, w: 35, h: 35, type: 'fallingSpike', speed: 16 }
        ], goal: { x: 550, y: 195, w: 25, h: 45 }
    },
    6: { // Lightning Jump Trap (မခုန်ဘဲ အပေါ်တက်မရ၊ ခုန်လျှင် အမြန်ကျလာမည်)
        traps: [
            { x: 220, y: 0, w: 35, h: 35, type: 'jumpTrapSpike', speed: 20 },
            { x: 380, y: 200, w: 30, h: 40, type: 'hiddenSpike' }
        ], goal: { x: 550, y: 195, w: 25, h: 45 }
    },
    7: { // Triple Fake Goal Trap
        traps: [
            { x: 200, y: 195, w: 30, h: 45, type: 'fakeGoal' },
            { x: 350, y: 195, w: 30, h: 45, type: 'fakeGoal' },
            { x: 200, y: 0, w: 35, h: 35, type: 'fallingSpike', speed: 18 }
        ], goal: { x: 550, y: 195, w: 25, h: 45 }
    },
    8: { // Chaser + Double Pit Trap
        traps: [
            { x: 100, y: 240, w: 70, h: 60, type: 'fakeGround' },
            { x: 250, y: 240, w: 70, h: 60, type: 'fakeGround' },
            { x: 510, y: 215, w: 25, h: 25, type: 'chaserSpike', speed: 12 }
        ], goal: { x: 550, y: 195, w: 25, h: 45 }
    },
    9: { // Heavy Spike Rain (အဆမတန် မြန်သော သံဆူးမိုး)
        traps: [
            { x: 100, y: 0, w: 30, h: 30, type: 'fallingSpike', speed: 16 },
            { x: 200, y: 0, w: 30, h: 30, type: 'fallingSpike', speed: 19 },
            { x: 300, y: 0, w: 30, h: 30, type: 'fallingSpike', speed: 17 },
            { x: 400, y: 0, w: 30, h: 30, type: 'fallingSpike', speed: 20 }
        ], goal: { x: 550, y: 195, w: 25, h: 45 }
    },
    10: { // Reverse + Fast Chaser + Fake Pit
        reverse: true,
        traps: [
            { x: 140, y: 240, w: 80, h: 60, type: 'fakeGround' },
            { x: 320, y: 200, w: 30, h: 40, type: 'hiddenSpike' },
            { x: 480, y: 215, w: 25, h: 25, type: 'chaserSpike', speed: 11 }
        ], goal: { x: 550, y: 195, w: 25, h: 45 }
    },
    11: { // Insane Speed Bullet Chasers
        traps: [
            { x: 500, y: 215, w: 20, h: 25, type: 'chaserSpike', speed: 13 },
            { x: 560, y: 215, w: 20, h: 25, type: 'chaserSpike', speed: 15 }
        ], goal: { x: 550, y: 195, w: 25, h: 45 }
    },
    12: { // Death Goal Trap Combo
        traps: [
            { x: 180, y: 195, w: 30, h: 45, type: 'fakeGoal' },
            { x: 185, y: 200, w: 20, h: 40, type: 'hiddenSpike' },
            { x: 350, y: 240, w: 90, h: 60, type: 'fakeGround' },
            { x: 480, y: 0, w: 30, h: 30, type: 'fallingSpike', speed: 18 }
        ], goal: { x: 550, y: 195, w: 25, h: 45 }
    },
    13: { // Reverse + 4 Spikes Torrent
        reverse: true,
        traps: [
            { x: 120, y: 0, w: 35, h: 35, type: 'fallingSpike', speed: 17 },
            { x: 230, y: 0, w: 35, h: 35, type: 'fallingSpike', speed: 20 },
            { x: 340, y: 0, w: 35, h: 35, type: 'fallingSpike', speed: 18 },
            { x: 450, y: 0, w: 35, h: 35, type: 'fallingSpike', speed: 21 }
        ], goal: { x: 550, y: 195, w: 25, h: 45 }
    },
    14: { // Jump Trap & Invisible Wall Combo
        traps: [
            { x: 180, y: 0, w: 35, h: 35, type: 'jumpTrapSpike', speed: 22 },
            { x: 320, y: 200, w: 30, h: 40, type: 'hiddenSpike' },
            { x: 460, y: 215, w: 25, h: 25, type: 'chaserSpike', speed: 13 }
        ], goal: { x: 550, y: 195, w: 25, h: 45 }
    },
    15: { // NIGHTMARE MODE: Complete Chaos
        reverse: true,
        traps: [
            { x: 90, y: 240, w: 60, h: 60, type: 'fakeGround' },
            { x: 180, y: 0, w: 30, h: 30, type: 'fallingSpike', speed: 20 },
            { x: 270, y: 200, w: 30, h: 40, type: 'hiddenSpike' },
            { x: 370, y: 0, w: 30, h: 30, type: 'jumpTrapSpike', speed: 22 },
            { x: 460, y: 215, w: 25, h: 25, type: 'chaserSpike', speed: 14 },
            { x: 500, y: 195, w: 30, h: 45, type: 'fakeGoal' }
        ], goal: { x: 550, y: 195, w: 25, h: 45 }
    }
};

let currentTraps = JSON.parse(JSON.stringify(levels[currentLevel].traps));
let currentGoal = levels[currentLevel].goal;

// Controls setup
window.addEventListener('keydown', (e) => {
    const isReverse = levels[currentLevel].reverse;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys[isReverse ? 'right' : 'left'] = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys[isReverse ? 'left' : 'right'] = true;
    if ((e.code === 'ArrowUp' || e.code === 'Space' || e.code === 'KeyW') && player.isGrounded) jump();
    if (gameOver && e.code === 'Space') resetPlayer();
});

window.addEventListener('keyup', (e) => {
    const isReverse = levels[currentLevel].reverse;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys[isReverse ? 'right' : 'left'] = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys[isReverse ? 'left' : 'right'] = false;
});

// Mobile Controls
const btnLeft = document.getElementById('btnLeft');
const btnRight = document.getElementById('btnRight');
const btnJump = document.getElementById('btnJump');

function jump() {
    if (player.isGrounded) {
        player.dy = -player.jumpForce;
        player.isGrounded = false;
        currentTraps.forEach(t => { if (t.type === 'jumpTrapSpike') t.active = true; });
    }
}

function handleTouchBtn(elem, action, start) {
    elem.addEventListener(start ? 'touchstart' : 'touchend', (e) => {
        e.preventDefault();
        const isReverse = levels[currentLevel].reverse;
        if (gameOver && start) { resetPlayer(); return; }

        if (action === 'left') keys[isReverse ? 'right' : 'left'] = start;
        if (action === 'right') keys[isReverse ? 'left' : 'right'] = start;
        if (action === 'jump' && start) jump();
    }, { passive: false });
}

handleTouchBtn(btnLeft, 'left', true);
handleTouchBtn(btnLeft, 'left', false);
handleTouchBtn(btnRight, 'right', true);
handleTouchBtn(btnRight, 'right', false);
handleTouchBtn(btnJump, 'jump', true);

canvas.addEventListener('touchstart', (e) => {
    if (gameOver) { e.preventDefault(); resetPlayer(); }
});

function killPlayer() {
    deaths++;
    deathEl.textContent = deaths;
    gameOver = true;
}

function resetPlayer() {
    player.x = 30; player.y = 200;
    player.dx = 0; player.dy = 0;
    gameOver = false;
    currentTraps = JSON.parse(JSON.stringify(levels[currentLevel].traps));
}

function nextLevel() {
    if (currentLevel < MAX_LEVEL) {
        currentLevel++;
        resetPlayer();
    } else {
        gameWon = true;
    }
}

function update() {
    if (gameOver || gameWon) return;

    if (keys.left) player.x -= player.speed;
    if (keys.right) player.x += player.speed;

    player.dy += player.gravity;
    player.y += player.dy;

    let onFakeGround = false;
    currentTraps.forEach(t => {
        if (t.type === 'fakeGround' && player.x + player.width > t.x && player.x < t.x + t.w) {
            t.active = true;
            onFakeGround = true;
        }
    });

    if (player.y >= 222 && !onFakeGround) {
        player.y = 222;
        player.dy = 0;
        player.isGrounded = true;
    }

    currentTraps.forEach(t => {
        // Trigger Distances ပိုမိုနီးကပ်ပြီး တုံ့ပြန်ချိန် ပိုနည်းသွားမည်
        if ((t.type === 'fallingSpike' || t.type === 'fallingRoof') && player.x > t.x - 90) {
            t.active = true;
            t.y += t.speed;
        }
        if (t.type === 'jumpTrapSpike' && t.active) t.y += t.speed;
        if (t.type === 'hiddenSpike' && player.x > t.x - 60) t.active = true;
        if (t.type === 'chaserSpike' && player.x > 110) {
            t.active = true;
            t.x -= t.speed;
        }

        if (t.active &&
            player.x < t.x + t.w &&
            player.x + player.width > t.x &&
            player.y < t.y + t.h &&
            player.y + player.height > t.y) {
            killPlayer();
        }
    });

    if (player.y > canvas.height) killPlayer();

    if (player.x < currentGoal.x + currentGoal.w &&
        player.x + player.width > currentGoal.x &&
        player.y < currentGoal.y + currentGoal.h &&
        player.y + player.height > currentGoal.y) {
        nextLevel();
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#444';
    ctx.fillRect(0, 240, canvas.width, 60);

    ctx.fillStyle = '#ffcc00';
    ctx.font = '16px sans-serif';
    ctx.fillText(`LEVEL: ${currentLevel} / ${MAX_LEVEL}`, 20, 30);

    if (levels[currentLevel].reverse) {
        ctx.fillStyle = '#ff3366';
        ctx.fillText(`⚠️ REVERSE CONTROLS!`, 150, 30);
    }

    currentTraps.forEach(t => {
        if (t.type === 'fakeGround' && t.active) {
            ctx.fillStyle = '#222';
            ctx.fillRect(t.x, 240, t.w, 60);
        }
        if (t.active && t.type !== 'fakeGround' && t.type !== 'fakeGoal') {
            ctx.fillStyle = '#ff3366';
            ctx.fillRect(t.x, t.y, t.w, t.h);
        }
        if (t.type === 'fakeGoal') {
            ctx.fillStyle = '#ffcc00';
            ctx.fillRect(t.x, t.y, t.w, t.h);
        }
    });

    ctx.fillStyle = '#00ffcc';
    ctx.fillRect(player.x, player.y, player.width, player.height);

    ctx.fillStyle = '#33ff66';
    ctx.fillRect(currentGoal.x, currentGoal.y, currentGoal.w, currentGoal.h);

    if (gameOver) {
        ctx.fillStyle = 'rgba(0,0,0,0.85)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ff3366';
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`YOU GOT DESTROYED ON LEVEL ${currentLevel}! 💀`, canvas.width / 2, 130);
        ctx.font = '16px sans-serif';
        ctx.fillStyle = '#fff';
        ctx.fillText('Tap Screen or Button to Retry', canvas.width / 2, 170);
        ctx.textAlign = 'start';
    }

    if (gameWon) {
        ctx.fillStyle = 'rgba(0,0,0,0.9)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#33ff66';
        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🏆 YOU SURVIVED THE HARDCORE MODE! 🏆', canvas.width / 2, 130);
        ctx.font = '18px sans-serif';
        ctx.fillStyle = '#fff';
        ctx.fillText(`Total Deaths: ${deaths}`, canvas.width / 2, 170);
        ctx.textAlign = 'start';
    }
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

loop();
