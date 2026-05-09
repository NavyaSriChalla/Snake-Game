const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const gameOverScreen = document.getElementById('gameOverScreen');
const startScreen = document.getElementById('startScreen');
const finalScoreElement = document.getElementById('finalScore');
const restartBtn = document.getElementById('restartBtn');
const startBtn = document.getElementById('startBtn');

// Internal game resolution logic
const gridSize = 20;
const tileCount = canvas.width / gridSize;

let snake = [];
let dx = 0;
let dy = 0;
let nextDx = 0;
let nextDy = 0;
let foodX;
let foodY;
let score = 0;
let gameLoopTimeout;
let isGameOver = false;
let isGameStarted = false;

// Neon colors based on user prompt
const snakeColor = '#0ff'; // Cyan
const snakeGlow = 'rgba(0, 255, 255, 0.8)';
const foodColor = '#f0f'; // Pink
const foodGlow = 'rgba(255, 0, 255, 0.8)';

function initGame() {
    // Starting position in the middle
    snake = [
        { x: 10, y: 10 },
        { x: 10, y: 11 },
        { x: 10, y: 12 }
    ];
    
    // Initial movement direction (up)
    dx = 0;
    dy = -1;
    nextDx = 0;
    nextDy = -1;
    
    score = 0;
    scoreElement.textContent = score;
    isGameOver = false;
    isGameStarted = true;
    
    gameOverScreen.classList.add('hidden');
    startScreen.classList.add('hidden');
    
    placeFood();
    clearTimeout(gameLoopTimeout);
    gameLoop();
}

function gameLoop() {
    if (isGameOver) return;
    
    // Apply queued direction
    dx = nextDx;
    dy = nextDy;
    
    // Calculate new head position
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };
    
    // Wall Collision detection
    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        handleGameOver();
        return;
    }
    
    // Self Collision detection
    for (let i = 0; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            handleGameOver();
            return;
        }
    }
    
    // Move snake
    snake.unshift(head);
    
    // Food Collision detection
    if (head.x === foodX && head.y === foodY) {
        score += 10;
        scoreElement.textContent = score;
        placeFood();
    } else {
        // Remove tail if no food eaten
        snake.pop();
    }
    
    drawGame();
    
    // Calculate dynamic speed (faster as score increases)
    // Base speed: 120ms, Minimum speed (fastest): 50ms
    const speed = Math.max(50, 120 - (score / 10) * 3);
    gameLoopTimeout = setTimeout(gameLoop, speed);
}

function drawGame() {
    // Clear canvas
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw Food
    ctx.shadowBlur = 15;
    ctx.shadowColor = foodGlow;
    ctx.fillStyle = foodColor;
    // Draw slightly smaller to leave a gap between grid lines
    ctx.fillRect(foodX * gridSize + 2, foodY * gridSize + 2, gridSize - 4, gridSize - 4);
    
    // Draw Snake
    ctx.shadowBlur = 10;
    ctx.shadowColor = snakeGlow;
    ctx.fillStyle = snakeColor;
    
    for (let i = 0; i < snake.length; i++) {
        // Head is slightly brighter
        if (i === 0) {
            ctx.shadowBlur = 15;
            ctx.fillStyle = '#e0ffff'; // Lighter cyan for head
        } else {
            ctx.shadowBlur = 10;
            ctx.fillStyle = snakeColor;
        }
        ctx.fillRect(snake[i].x * gridSize + 1, snake[i].y * gridSize + 1, gridSize - 2, gridSize - 2);
    }
    
    // Reset shadow to prevent artifacts
    ctx.shadowBlur = 0;
}

function placeFood() {
    let validPosition = false;
    while (!validPosition) {
        foodX = Math.floor(Math.random() * tileCount);
        foodY = Math.floor(Math.random() * tileCount);
        validPosition = true;
        
        // Ensure food doesn't spawn on snake
        for (let segment of snake) {
            if (segment.x === foodX && segment.y === foodY) {
                validPosition = false;
                break;
            }
        }
    }
}

function handleGameOver() {
    isGameOver = true;
    isGameStarted = false;
    finalScoreElement.textContent = score;
    gameOverScreen.classList.remove('hidden');
}

// Control Input Handling
function changeDirection(newDx, newDy) {
    // Prevent 180-degree turns
    if (newDx !== 0 && dx !== 0) return;
    if (newDy !== 0 && dy !== 0) return;
    
    nextDx = newDx;
    nextDy = newDy;
}

// Keyboard controls
document.addEventListener('keydown', (e) => {
    if(!isGameStarted) return;
    
    // Prevent default scrolling for arrow keys
    if(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
    }
    
    switch(e.key) {
        case 'ArrowUp':
            changeDirection(0, -1);
            break;
        case 'ArrowDown':
            changeDirection(0, 1);
            break;
        case 'ArrowLeft':
            changeDirection(-1, 0);
            break;
        case 'ArrowRight':
            changeDirection(1, 0);
            break;
    }
});

// Touch/Swipe controls for mobile
let touchStartX = 0;
let touchStartY = 0;

document.addEventListener('touchstart', e => {
    if (!isGameStarted) return;
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
}, {passive: false});

document.addEventListener('touchmove', e => {
    // Prevent scrolling when swiping on the canvas area
    if (e.target.closest('.canvas-wrapper') || e.target === canvas) {
        e.preventDefault();
    }
}, {passive: false});

document.addEventListener('touchend', e => {
    if (!isGameStarted) return;
    let touchEndX = e.changedTouches[0].screenX;
    let touchEndY = e.changedTouches[0].screenY;
    handleSwipe(touchStartX, touchStartY, touchEndX, touchEndY);
});

function handleSwipe(startX, startY, endX, endY) {
    const diffX = endX - startX;
    const diffY = endY - startY;
    
    // Minimum swipe distance
    if (Math.abs(diffX) < 30 && Math.abs(diffY) < 30) return;

    if (Math.abs(diffX) > Math.abs(diffY)) {
        // Horizontal swipe
        if (diffX > 0) { // Right
            changeDirection(1, 0);
        } else { // Left
            changeDirection(-1, 0);
        }
    } else {
        // Vertical swipe
        if (diffY > 0) { // Down
            changeDirection(0, 1);
        } else { // Up
            changeDirection(0, -1);
        }
    }
}

// Button listeners
startBtn.addEventListener('click', initGame);
restartBtn.addEventListener('click', initGame);

// Initial empty draw (show start screen)
drawGame();
