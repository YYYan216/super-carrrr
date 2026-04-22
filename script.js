const gameContainer = document.getElementById('game-container');
const startScreen = document.getElementById('start-screen');
const rulesScreen = document.getElementById('rules-screen');
const gamePlayScreen = document.getElementById('game-play-screen');
const gameOverScreen = document.getElementById('game-over-screen');

const startGameBtn = document.getElementById('start-game-btn');
const rulesBtn = document.getElementById('rules-btn');
const backToStartBtn = document.getElementById('back-to-start-btn');
const difficultySelect = document.getElementById('difficulty');
const restartGameBtn = document.getElementById('restart-game-btn');
const pauseResumeBtn = document.getElementById('pause-resume-btn');

const scoreDisplay = document.getElementById('score-display');
const finalScoreDisplay = document.getElementById('final-score');

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// Game variables
let gameRunning = false;
let paused = false;
let score = 0;
let animationFrameId;

// Player car
const player = {
    width: 30,
    height: 50,
    x: canvas.width / 2 - 15,
    y: canvas.height - 100, // Move car slightly up from the bottom
    speed: 5,
    dx: 0, // change in x for movement
    dy: 0, // change in y for movement
    minY: canvas.height * 0.6, // Car cannot go higher than this
    maxY: canvas.height - 70 // Car cannot go lower than this
};

// Obstacles
let obstacles = [];
let obstacleInterval; // To clear interval on game end

// Scenery
let scenery = [];
let sceneryInterval;

// Game speed (world scrolling speed)
let gameSpeed = 0;
let roadScrollOffset = 0; // For animating road markings

// Difficulty settings
const difficulties = {
    easy: {
        baseGameSpeed: 2,
        obstacleFrequency: 2000, // ms
        sceneryFrequency: 500, // ms
        playerSpeed: 5, // Horizontal speed
        playerVerticalSpeed: 2, // Vertical speed
        maxGameSpeed: 8,
        minGameSpeed: 1,
        speedChangeRate: 0.2
    },
    medium: {
        baseGameSpeed: 3,
        obstacleFrequency: 1500,
        sceneryFrequency: 400,
        playerSpeed: 6,
        playerVerticalSpeed: 3,
        maxGameSpeed: 10,
        minGameSpeed: 1.5,
        speedChangeRate: 0.2
    },
    hard: {
        baseGameSpeed: 4,
        obstacleFrequency: 1000,
        sceneryFrequency: 300,
        playerSpeed: 7,
        playerVerticalSpeed: 4,
        maxGameSpeed: 12,
        minGameSpeed: 2,
        speedChangeRate: 0.2
    }
};
let currentDifficulty = difficulties.easy; // Default difficulty

// --- Screen Management ---
function showScreen(screen) {
    console.log('Showing screen:', screen.id); // Debug log
    document.querySelectorAll('.game-screen').forEach(s => {
        s.classList.remove('active');
    });
    screen.classList.add('active');
}

// --- Game Functions ---
function initGame() {
    console.log('Initializing game...'); // Debug log
    score = 0;
    scoreDisplay.textContent = `分數: ${score}`;
    player.x = canvas.width / 2 - player.width / 2;
    player.y = canvas.height - 100; // Initial car position
    player.dx = 0;
    player.dy = 0;
    obstacles = [];
    scenery = [];
    gameRunning = true;
    paused = false;
    pauseResumeBtn.textContent = '暫停';
    currentDifficulty = difficulties[difficultySelect.value];
    player.speed = currentDifficulty.playerSpeed;
    gameSpeed = currentDifficulty.baseGameSpeed; // Initialize game speed

    if (obstacleInterval) {
        clearInterval(obstacleInterval);
    }
    obstacleInterval = setInterval(createObstacle, currentDifficulty.obstacleFrequency);

    if (sceneryInterval) {
        clearInterval(sceneryInterval);
    }
    sceneryInterval = setInterval(createScenery, currentDifficulty.sceneryFrequency);

    startGameLoop();
}

function startGameLoop() {
    if (!gameRunning || paused) {
        return;
    }
    update();
    draw();
    animationFrameId = requestAnimationFrame(startGameLoop);
}

function update() {
    // Update road scroll offset
    roadScrollOffset = (roadScrollOffset + gameSpeed) % 40; // 40 is the dash length + space

    // Move player car horizontally
    player.x += player.dx;
    // Move player car vertically
    player.y += player.dy;

    // Prevent player from going off-screen horizontally
    if (player.x < 0) {
        player.x = 0;
    }
    if (player.x + player.width > canvas.width) {
        player.x = canvas.width - player.width;
    }

    // Prevent player from going off-screen vertically
    if (player.y < player.minY) {
        player.y = player.minY;
    }
    if (player.y > player.maxY) {
        player.y = player.maxY;
    }

    // Move obstacles downwards (relative to scrolling world)
    obstacles.forEach(obstacle => {
        obstacle.y += gameSpeed;
    });

    // Remove off-screen obstacles and update score
    obstacles = obstacles.filter(obstacle => {
        if (obstacle.y > canvas.height) {
            score += 10 * (gameSpeed / currentDifficulty.baseGameSpeed); // Score scales with speed
            scoreDisplay.textContent = `分數: ${Math.floor(score)}`;
            return false; // Remove obstacle
        }
        return true;
    });

    // Move scenery downwards
    scenery.forEach(item => {
        item.y += gameSpeed;
    });
    scenery = scenery.filter(item => item.y < canvas.height);


    // Collision detection
    obstacles.forEach(obstacle => {
        if (
            player.x < obstacle.x + obstacle.width &&
            player.x + player.width > obstacle.x &&
            player.y < obstacle.y + obstacle.height &&
            player.y + player.height > obstacle.y
        ) {
            gameOver();
        }
    });
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height); // Clear canvas

    // Draw road background
    ctx.fillStyle = '#606060'; // Dark grey road
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw scenery (before road markings and car)
    scenery.forEach(item => {
        ctx.fillStyle = item.color;
        if (item.type === 'tree') {
            // Simple tree: triangle top, rectangle trunk
            ctx.beginPath();
            ctx.moveTo(item.x + item.width / 2, item.y);
            ctx.lineTo(item.x, item.y + item.height);
            ctx.lineTo(item.x + item.width, item.y + item.height);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#8B4513'; // Brown trunk
            ctx.fillRect(item.x + item.width * 0.4, item.y + item.height, item.width * 0.2, item.height * 0.5);
        } else if (item.type === 'bush') {
            // Simple bush: rounded rectangle
            ctx.beginPath();
            ctx.arc(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, 0, Math.PI * 2);
            ctx.fill();
        }
    });

    // Draw road markings (dashed line in the middle)
    ctx.strokeStyle = '#FFFFFF'; // White lines
    ctx.lineWidth = 5;
    ctx.setLineDash([20, 20]); // Dashed line: 20px line, 20px space
    ctx.lineDashOffset = -roadScrollOffset; // Animate dashes
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();

    // Draw road edges (solid lines)
    ctx.setLineDash([]); // Solid line
    ctx.lineWidth = 8; // Thicker edge lines
    ctx.beginPath();
    ctx.moveTo(canvas.width * 0.1, 0); // Left edge
    ctx.lineTo(canvas.width * 0.1, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(canvas.width * 0.9, 0); // Right edge
    ctx.lineTo(canvas.width * 0.9, canvas.height);
    ctx.stroke();

    // Draw player car (simple, stylized shape)
    ctx.fillStyle = '#e74c3c'; // Red main body
    ctx.fillRect(player.x, player.y + 5, player.width, player.height - 10); // Main body

    // Cabin
    ctx.fillStyle = '#c0392b'; // Darker red cabin
    ctx.fillRect(player.x + player.width * 0.2, player.y, player.width * 0.6, player.height * 0.6);

    // Wheels
    ctx.fillStyle = '#34495e'; // Dark grey
    ctx.fillRect(player.x - 5, player.y + player.height * 0.7, 5, 10); // Left rear wheel
    ctx.fillRect(player.x + player.width, player.y + player.height * 0.7, 5, 10); // Right rear wheel
    ctx.fillRect(player.x - 5, player.y + player.height * 0.1, 5, 10); // Left front wheel
    ctx.fillRect(player.x + player.width, player.y + player.height * 0.1, 5, 10); // Right front wheel

    // Draw obstacles
    obstacles.forEach(obstacle => {
        if (obstacle.type === 'car') {
            // Draw car-like obstacle (simplified and stylized)
            ctx.fillStyle = obstacle.color; // Random color for obstacle car
            ctx.fillRect(obstacle.x, obstacle.y + 5, obstacle.width, obstacle.height - 10); // Main body

            ctx.fillStyle = 'rgba(0,0,0,0.5)'; // Darker for cabin
            ctx.beginPath();
            ctx.moveTo(obstacle.x + obstacle.width * 0.15, obstacle.y + 5);
            ctx.lineTo(obstacle.x + obstacle.width * 0.3, obstacle.y);
            ctx.lineTo(obstacle.x + obstacle.width * 0.7, obstacle.y);
            ctx.lineTo(obstacle.x + obstacle.width * 0.85, obstacle.y + 5);
            ctx.closePath();
            ctx.fill();

            // Wheels
            ctx.fillStyle = '#34495e'; // Dark grey
            ctx.beginPath();
            ctx.arc(obstacle.x + obstacle.width * 0.2, obstacle.y + obstacle.height - 5, 5, 0, Math.PI * 2); // Left wheel
            ctx.arc(obstacle.x + obstacle.width * 0.8, obstacle.y + obstacle.height - 5, 5, 0, Math.PI * 2); // Right wheel
            ctx.fill();

        } else {
            // Draw block obstacle
            ctx.fillStyle = '#34495e'; // Dark grey for block
            ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
        }
    });
}

function createObstacle() {
    const obstacleWidth = 20 + Math.random() * 40; // Random width between 20 and 60
    const obstacleHeight = 20 + Math.random() * 40; // Random height between 20 and 60
    const obstacleX = Math.random() * (canvas.width * 0.8 - obstacleWidth) + canvas.width * 0.1; // Ensure obstacles are on the road
    const obstacleY = -obstacleHeight; // Start above canvas
    const type = Math.random() < 0.8 ? 'car' : 'block'; // 80% chance of being a car

    obstacles.push({
        x: obstacleX,
        y: obstacleY,
        width: obstacleWidth,
        height: obstacleHeight,
        type: type,
        color: `hsl(${Math.random() * 360}, 70%, 50%)` // Random color for cars
    });
}

function createScenery() {
    const side = Math.random() < 0.5 ? 'left' : 'right';
    const type = Math.random() < 0.7 ? 'tree' : 'bush'; // More trees than bushes
    let x, width, height, color;

    if (side === 'left') {
        x = Math.random() * (canvas.width * 0.1 - 20); // Left of the road edge
    } else {
        x = canvas.width * 0.9 + Math.random() * (canvas.width * 0.1 - 20); // Right of the road edge
    }

    if (type === 'tree') {
        width = 20 + Math.random() * 20;
        height = 30 + Math.random() * 30;
        color = '#27AE60'; // Green
    } else { // bush
        width = 15 + Math.random() * 15;
        height = 15 + Math.random() * 15;
        color = '#2ECC71'; // Lighter green
    }

    scenery.push({
        x: x,
        y: -height, // Start above canvas
        width: width,
        height: height,
        type: type,
        color: color
    });
}

function gameOver() {
    gameRunning = false;
    cancelAnimationFrame(animationFrameId);
    clearInterval(obstacleInterval);
    clearInterval(sceneryInterval);
    finalScoreDisplay.textContent = Math.floor(score);
    showScreen(gameOverScreen);
}

function togglePause() {
    paused = !paused;
    if (paused) {
        cancelAnimationFrame(animationFrameId);
        pauseResumeBtn.textContent = '繼續';
    } else {
        startGameLoop();
        pauseResumeBtn.textContent = '暫停';
    }
}

// --- Event Listeners ---
startGameBtn.addEventListener('click', () => {
    console.log('Start Game button clicked.'); // Debug log
    showScreen(gamePlayScreen);
    initGame();
});

rulesBtn.addEventListener('click', () => {
    showScreen(rulesScreen);
});

backToStartBtn.addEventListener('click', () => {
    showScreen(startScreen);
});

restartGameBtn.addEventListener('click', () => {
    showScreen(startScreen);
});

pauseResumeBtn.addEventListener('click', togglePause);

document.addEventListener('keydown', e => {
    if (!gameRunning || paused) return;

    if (e.key === 'ArrowLeft') {
        player.dx = -player.speed;
    } else if (e.key === 'ArrowRight') {
        player.dx = player.speed;
    } else if (e.key === 'ArrowUp') {
        player.dy = -currentDifficulty.playerVerticalSpeed; // Move car up
        gameSpeed = Math.min(gameSpeed + currentDifficulty.speedChangeRate, currentDifficulty.maxGameSpeed);
    } else if (e.key === 'ArrowDown') {
        player.dy = currentDifficulty.playerVerticalSpeed; // Move car down
        gameSpeed = Math.max(gameSpeed - currentDifficulty.speedChangeRate, currentDifficulty.minGameSpeed);
    }
});

document.addEventListener('keyup', e => {
    if (!gameRunning || paused) return;

    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        player.dx = 0;
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        player.dy = 0; // Stop vertical movement
    }
});

// Initial screen
showScreen(startScreen);