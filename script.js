const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const victoryScreen = document.getElementById('victory-screen');

let gameState = 'START'; 
let score = 0;
let animationId;

const paddle = {
    width: 120,
    height: 14,
    x: canvas.width / 2 - 60,
    y: canvas.height - 40,
    speed: 8,
    color: '#0ff',
    glow: '#0ff'
};

let balls = [];
let items = [];
const BALL_SPEED = 6;

const brickRowCount = 6;
const brickColumnCount = 9;
const brickWidth = 72;
const brickHeight = 24;
const brickPadding = 12;
const brickOffsetTop = 70;
const brickOffsetLeft = 28;
let bricks = [];

const colors = ['#ff0055', '#ff4400', '#ffaa00', '#00ffaa', '#00ccff', '#aa00ff'];

function initBricks() {
    bricks = [];
    for (let c = 0; c < brickColumnCount; c++) {
        bricks[c] = [];
        for (let r = 0; r < brickRowCount; r++) {
            bricks[c][r] = { x: 0, y: 0, status: 1, color: colors[r] };
        }
    }
}

let rightPressed = false;
let leftPressed = false;

document.addEventListener('keydown', (e) => {
    if (e.key === 'Right' || e.key === 'ArrowRight') rightPressed = true;
    else if (e.key === 'Left' || e.key === 'ArrowLeft') leftPressed = true;
    else if (e.key === ' ' || e.key === 'Spacebar') handleAction();
});

document.addEventListener('keyup', (e) => {
    if (e.key === 'Right' || e.key === 'ArrowRight') rightPressed = false;
    else if (e.key === 'Left' || e.key === 'ArrowLeft') leftPressed = false;
});

document.addEventListener('mousedown', handleAction);
canvas.addEventListener('mousemove', (e) => {
    if (gameState === 'PLAYING') {
        const relativeX = e.clientX - canvas.getBoundingClientRect().left;
        if (relativeX > 0 && relativeX < canvas.width) {
            paddle.x = relativeX - paddle.width / 2;
        }
    }
});

function handleAction() {
    if (gameState === 'START' || gameState === 'GAME_OVER' || gameState === 'VICTORY') {
        startGame();
    }
}

function startGame() {
    gameState = 'PLAYING';
    startScreen.classList.replace('visible', 'hidden');
    gameOverScreen.classList.replace('visible', 'hidden');
    victoryScreen.classList.replace('visible', 'hidden');
    score = 0;
    scoreElement.innerText = score;
    initBricks();
    resetBall();
    paddle.x = canvas.width / 2 - paddle.width / 2;
    if (animationId) cancelAnimationFrame(animationId);
    gameLoop();
}

function resetBall() {
    balls = [{
        x: canvas.width / 2,
        y: canvas.height - 60,
        radius: 8,
        speed: BALL_SPEED,
        dx: BALL_SPEED * (Math.random() > 0.5 ? 1 : -1),
        dy: -BALL_SPEED,
        color: '#fff',
        glow: '#fff',
        curveTimer: 0
    }];
    items = [];
}

function drawBallsAndItems() {
    balls.forEach(b => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.shadowBlur = 15;
        ctx.shadowColor = b.glow;
        ctx.fill();
        ctx.closePath();
        ctx.shadowBlur = 0;
    });

    items.forEach(item => {
        ctx.beginPath();
        ctx.arc(item.x, item.y, item.radius, 0, Math.PI*2);
        ctx.fillStyle = '#0f0';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#0f0';
        ctx.fill();
        ctx.closePath();
        ctx.shadowBlur = 0;
    });
}

function drawPaddle() {
    ctx.beginPath();
    ctx.rect(paddle.x, paddle.y, paddle.width, paddle.height);
    ctx.fillStyle = paddle.color;
    ctx.shadowBlur = 20;
    ctx.shadowColor = paddle.glow;
    ctx.fill();
    ctx.closePath();
    ctx.shadowBlur = 0;
}

function drawBricks() {
    for (let c = 0; c < brickColumnCount; c++) {
        for (let r = 0; r < brickRowCount; r++) {
            if (bricks[c][r].status === 1) {
                const brickX = c * (brickWidth + brickPadding) + brickOffsetLeft;
                const brickY = r * (brickHeight + brickPadding) + brickOffsetTop;
                bricks[c][r].x = brickX;
                bricks[c][r].y = brickY;

                ctx.beginPath();
                ctx.rect(brickX, brickY, brickWidth, brickHeight);
                ctx.fillStyle = bricks[c][r].color;
                ctx.shadowBlur = 12;
                ctx.shadowColor = bricks[c][r].color;
                ctx.fill();
                ctx.closePath();
                ctx.shadowBlur = 0;
            }
        }
    }
}

function collisionDetection(bBall) {
    for (let c = 0; c < brickColumnCount; c++) {
        for (let r = 0; r < brickRowCount; r++) {
            const br = bricks[c][r];
            if (br.status === 1) {
                if (bBall.x > br.x && bBall.x < br.x + brickWidth && bBall.y > br.y && bBall.y < br.y + brickHeight) {
                    bBall.dy = -bBall.dy;
                    br.status = 0;
                    score += 10;
                    scoreElement.innerText = score;
                    if (Math.random() < 0.20) {
                        items.push({ x: br.x + brickWidth/2, y: br.y + brickHeight/2, radius: 6, speed: 3 });
                    }
                }
            }
        }
    }
}

function update() {
    if (!paddle.history) paddle.history = [];
    paddle.history.push(paddle.x);
    if (paddle.history.length > 18) paddle.history.shift(); // 18 frames = ~0.3 seconds

    let oldPaddleX = paddle.x;
    if (rightPressed && paddle.x < canvas.width - paddle.width) paddle.x += paddle.speed;
    else if (leftPressed && paddle.x > 0) paddle.x -= paddle.speed;
    let paddleDx = paddle.x - oldPaddleX;

    for (let i = items.length - 1; i >= 0; i--) {
        let item = items[i];
        item.y += item.speed;
        if (item.y + item.radius > paddle.y && item.y - item.radius < paddle.y + paddle.height &&
            item.x > paddle.x && item.x < paddle.x + paddle.width) {
            items.splice(i, 1);
            balls.push({ 
                x: paddle.x + paddle.width / 2, 
                y: paddle.y - 10, 
                radius: 8, 
                speed: BALL_SPEED, 
                dx: BALL_SPEED * (Math.random() > 0.5 ? 1 : -1), 
                dy: -BALL_SPEED, 
                color: '#0f0', 
                glow: '#0f0', 
                curveTimer: 0 
            });
        } else if (item.y > canvas.height) {
            items.splice(i, 1);
        }
    }

    for (let i = balls.length - 1; i >= 0; i--) {
        let b = balls[i];
        
        b.x += b.dx;
        b.y += b.dy;

        if (b.x + b.dx > canvas.width - b.radius || b.x + b.dx < b.radius) b.dx = -b.dx;
        if (b.y + b.dy < b.radius) b.dy = -b.dy;
        else if (b.y + b.dy > paddle.y - b.radius && b.y < paddle.y + paddle.height) {
            if (b.x > paddle.x && b.x < paddle.x + paddle.width) {
                // 커브(스핀)용: 패들의 시작점과 끝점의 차이 (방향성 있음)
                let paddleMovement = paddle.x - paddle.history[0]; 
                let spinInfluence = paddleMovement * 0.025; 
                b.dx += spinInfluence;
                
                // 속력 증가용: 공과 부딪히는 순간의 패들 '순간 속도' 사용
                let instantPaddleSpeed = Math.abs(paddleDx); 
                b.speed += instantPaddleSpeed * 0.3;
                
                // 너무 빨라져서 벽돌을 뚫고 지나가는 버그를 막기 위해 최대 속력 2.2배로 제한
                if (b.speed > BALL_SPEED * 2.2) b.speed = BALL_SPEED * 2.2;
                
                // 새로 계산된 목표 속력(b.speed)에 맞춰 dx 비율 조정
                let currentVectorSpeed = Math.sqrt(b.dx*b.dx + b.dy*b.dy);
                b.dx = (b.dx / currentVectorSpeed) * b.speed;
                
                let maxDx = b.speed * 0.92; // 공이 완전히 가로로 누워버리는 현상 방지
                if (b.dx > maxDx) b.dx = maxDx;
                if (b.dx < -maxDx) b.dx = -maxDx;
                
                b.dy = -Math.sqrt(b.speed*b.speed - b.dx*b.dx); 
            }
        } else if (b.y + b.dy > canvas.height - b.radius) {
            balls.splice(i, 1);
        }

        collisionDetection(b);
    }

    if (balls.length === 0) {
        gameState = 'GAME_OVER';
        gameOverScreen.classList.replace('hidden', 'visible');
    }

    let bricksRemaining = false;
    for(let c=0; c<brickColumnCount; c++) for(let r=0; r<brickRowCount; r++) if(bricks[c][r].status===1) bricksRemaining = true;
    
    if (!bricksRemaining && gameState === 'PLAYING') {
        gameState = 'VICTORY';
        victoryScreen.classList.replace('hidden', 'visible');
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBricks();
    drawBallsAndItems();
    drawPaddle();
}

function gameLoop() {
    if (gameState === 'PLAYING') {
        update();
        draw();
        animationId = requestAnimationFrame(gameLoop);
    }
}

initBricks();
draw();
