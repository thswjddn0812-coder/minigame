const mainMenu = document.getElementById("mainMenu");
const difficultyScreen = document.getElementById("difficultySelectScreen");
const gameScreen = document.getElementById("gameScreen");
const startBtn = document.getElementById("startBtn");
const musicList = document.getElementById("musicList");
const difficultyBtns = document.querySelectorAll(".difficultyBtn");
const gameArea = document.getElementById("gameArea");
const scoreBoard = document.getElementById("scoreBoard");
const timeBoard = document.getElementById("timeBoard");
const exitBtn = document.getElementById("exitBtn");
const bgm = document.getElementById("bgm");

let selectedMusic = null;
let selectedDifficulty = null;
let score = 0;
let timeCount = 0;
let timerInterval;
let gameInterval;
let currentCombo = 0;
let currentMaxKey = 3;

let lastSpawnedCoords = { x: null, y: null };

let isBarrageOnCooldown = false;
let barrageCooldownTimer = null;

// ◀◀◀ NEW: 등급 계산을 위한 총 노트 수
let totalNotesSpawned = 0;

let activeNotes = {
  // ◀◀◀ FIX: 키를 문자열로 수정
  1: [],
  2: [],
  3: [],
  4: [],
  5: [],
  6: [],
  7: [],
  8: [],
  9: [],
};

const musicData = [
  // ... (음악 데이터는 원본과 동일) ...
  {
    title: "whiplash",
    img: "https://kpop-center.com/wp-content/uploads/2024/09/aespa_main-2.png",
    url: "music/WhiplashMusic.mp3",
    video: "video/위플래쉬",
  },
  {
    title: "Spicy",
    img: "https://m.media-amazon.com/images/M/MV5BYzZiNTQ0NjQtZGY1ZS00NTMzLWFjMTEtMjEwODQyYThiYTE1XkEyXkFqcGc@._V1_FMjpg_UY2560_.jpg",
    url: "music/SpicyMusic.mp3",
  },
  {
    title: "Next Level",
    img: "https://talkimg.imbc.com/TVianUpload/tvian/TViews/image/2021/05/18/CY5aSs3PxF8f637569379930872110.JPG",
    url: "music/Next LevelMusic.mp3",
  },
  {
    title: "Black Mamba",
    img: "https://cdn.i-scmp.com/sites/default/files/styles/1200x800/public/d8/images/methode/2020/11/17/cccb52da-28bb-11eb-bf26-f2b76f37a526_image_hires_181902.jpg?itok=Fx3MdCcb&v=1605608350",
    url: "music/Black MambaMusic.mp3",
  },
  {
    title: "Dreams come True",
    img: "https://www.rappler.com/tachyon/2021/12/aespa-Dreams-come-true-mv.jpg?resize=1698%2C954&zoom=1",
    url: "music/Dreams Come TrueMusic.mp3",
  },
];

// 음악 리스트 생성
musicData.forEach((music, i) => {
  const item = document.createElement("div");
  item.className = "musicItem";
  item.innerHTML = `<img src="${music.img}" alt=""><span>${music.title}</span>`;
  item.addEventListener("click", () => {
    selectedMusic = music;
    mainMenu.classList.remove("active");
    difficultyScreen.classList.add("active");
  });
  musicList.appendChild(item);
});

startBtn.addEventListener("click", () => {
  musicList.scrollIntoView({ behavior: "smooth" });
});

// 난이도 선택
difficultyBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    selectedDifficulty = btn.textContent;
    difficultyScreen.classList.remove("active");
    gameScreen.classList.add("active");
    console.log(selectedDifficulty);
    startGame();
  });
});

// 게임 시작
function startGame() {
  gameArea.innerHTML = "";
  score = 0;
  scoreBoard.innerText = `Score: ${score}`;
  currentCombo = 0;
  lastSpawnedCoords = { x: null, y: null };
  totalNotesSpawned = 0; // ◀◀◀ NEW: 총 노트 수 초기화

  isBarrageOnCooldown = false;
  if (barrageCooldownTimer) {
    clearTimeout(barrageCooldownTimer);
    barrageCooldownTimer = null;
  }

  activeNotes = {
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
    6: [],
    7: [],
    8: [],
    9: [],
  };

  gameScreen.style.backgroundImage = `url(${selectedMusic.img})`;
  gameScreen.style.backgroundSize = "cover";
  gameScreen.style.backgroundPosition = "center";

  bgm.src = selectedMusic.url;
  bgm.load();

  // ◀◀◀ BUG FIX: addEventListener -> onloadedmetadata ◀◀◀
  // (이벤트 리스너 중첩 버그 수정)
  bgm.onloadedmetadata = () => {
    timeCount = Math.floor(bgm.duration);
    timeBoard.innerText = `Time: ${timeCount}`;
    bgm.play();

    timerInterval = setInterval(() => {
      timeCount--;
      timeBoard.innerText = `Time: ${timeCount}`;
      if (timeCount <= 0) {
        endGame();
      }
    }, 1000);

    if (selectedDifficulty == "쉬움😃") {
      currentMaxKey = 3;
      gameInterval = setInterval(spawnHandler, 800);
    } else if (selectedDifficulty == "중간🤔") {
      currentMaxKey = 6;
      gameInterval = setInterval(spawnHandler, 600);
    } else if (selectedDifficulty == "어려움🥵") {
      currentMaxKey = 9;
      gameInterval = setInterval(spawnHandler, 400);
    }
    selectedDifficulty = "";
  };
}

function spawnHandler() {
  const BARRAGE_CHANCE = 0.15; // (이 부분은 이전 요청에서 되돌렸습니다)

  if (!isBarrageOnCooldown && Math.random() < BARRAGE_CHANCE) {
    // ◀◀◀ BARRAGE START ◀◀◀
    isBarrageOnCooldown = true;
    barrageCooldownTimer = setTimeout(() => {
      isBarrageOnCooldown = false;
      barrageCooldownTimer = null;
    }, 10000);

    const barrageCount = Math.floor(Math.random() * 3) + 3;
    const BARRAGE_SPEED = 150;
    const barrageNumber = String(Math.floor(Math.random() * currentMaxKey) + 1);

    function spawnBarrageNote(noteIndex) {
      if (noteIndex >= barrageCount) return;

      let x, y;
      if (lastSpawnedCoords.x === null || lastSpawnedCoords.y === null) {
        const newCoords = generateRandomSpawnCoords();
        x = newCoords.x;
        y = newCoords.y;
      } else {
        const newCoords = generateNearbySpawnCoords(
          lastSpawnedCoords.x,
          lastSpawnedCoords.y
        );
        x = newCoords.x;
        y = newCoords.y;
      }

      spawnCircle(barrageNumber, x, y);
      lastSpawnedCoords = { x, y };

      setTimeout(() => spawnBarrageNote(noteIndex + 1), BARRAGE_SPEED);
    }

    spawnBarrageNote(0);
  } else {
    // ◀◀◀ NORMAL NOTE ◀◀◀
    const number = String(Math.floor(Math.random() * currentMaxKey) + 1);
    const coords = generateRandomSpawnCoords();

    spawnCircle(number, coords.x, coords.y);
    lastSpawnedCoords = coords;
  }
}

// 50% 영역 내에서 랜덤 좌표를 생성하는 헬퍼 함수
function generateRandomSpawnCoords() {
  const size = 50;
  const rect = gameArea.getBoundingClientRect();
  const spawnAreaWidth = rect.width * 0.5;
  const spawnAreaHeight = rect.height * 0.5;
  const offsetX = rect.width * 0.25;
  const offsetY = rect.height * 0.25;

  const x = offsetX + Math.random() * (spawnAreaWidth - size);
  const y = offsetY + Math.random() * (spawnAreaHeight - size);
  return { x, y };
}

// 두 좌표가 겹치는지 확인하는 헬퍼 함수
function isOverlapping(x1, y1, x2, y2) {
  const size = 50;
  const dx = x1 - x2;
  const dy = y1 - y2;
  const distance = Math.sqrt(dx * dx + dy * dy);
  return distance < size;
}

// 겹치지 않는 근처 좌표를 찾도록 (최대 10회 시도)
function generateNearbySpawnCoords(baseX, baseY) {
  const size = 50;
  const rect = gameArea.getBoundingClientRect();
  const spawnAreaWidth = rect.width * 0.5;
  const spawnAreaHeight = rect.height * 0.5;
  const offsetX = rect.width * 0.25;
  const offsetY = rect.height * 0.25;

  const NEAR_RANGE = 120;
  const MAX_ATTEMPTS = 10;

  let newX, newY;
  let attempts = 0;

  do {
    const minX = Math.max(offsetX, baseX - NEAR_RANGE);
    const maxX = Math.min(offsetX + spawnAreaWidth - size, baseX + NEAR_RANGE);
    const minY = Math.max(offsetY, baseY - NEAR_RANGE);
    const maxY = Math.min(offsetY + spawnAreaHeight - size, baseY + NEAR_RANGE);

    newX = Math.random() * (maxX - minX) + minX;
    newY = Math.random() * (maxY - minY) + minY;
    attempts++;
  } while (isOverlapping(newX, newY, baseX, baseY) && attempts < MAX_ATTEMPTS);

  return { x: newX, y: newY };
}

function spawnCircle(targetNumber, targetX = null, targetY = null) {
  // ◀◀◀ NEW: 노트 생성 시 카운트 증가
  totalNotesSpawned++;

  const circle = document.createElement("div");
  const border = document.createElement("div");

  const number = String(targetNumber);
  const size = 50;
  let x, y;

  if (targetX !== null && targetY !== null) {
    x = targetX;
    y = targetY;
  } else {
    const coords = generateRandomSpawnCoords();
    x = coords.x;
    y = coords.y;
  }

  // circle 스타일
  circle.style.width = circle.style.height = `${size}px`;
  circle.style.background = `radial-gradient(circle at 30% 30%, #a29bfe, #6c5ce7)`;
  circle.style.boxShadow =
    "0 4px 15px rgba(108, 92, 231, 0.6), 0 0 10px rgba(255, 255, 255, 0.2)";
  circle.style.borderRadius = "50%";
  circle.style.position = "absolute";
  circle.style.left = `${x}px`;
  circle.style.top = `${y}px`;
  circle.style.display = "flex";
  circle.style.alignItems = "center";
  circle.style.justifyContent = "center";
  circle.style.fontSize = "24px";
  circle.style.fontWeight = "bold";
  circle.style.color = "white";
  circle.style.textShadow = "0 0 5px rgba(0,0,0,0.7)";
  circle.style.userSelect = "none";
  circle.innerText = number;

  // border 스타일
  border.style.width = border.style.height = `${size}px`;
  border.style.border = "2px solid red";
  border.style.borderRadius = "50%";
  border.style.position = "absolute";
  border.style.left = `${x}px`;
  border.style.top = `${y}px`;
  border.style.transformOrigin = "center";

  gameArea.appendChild(border);
  gameArea.appendChild(circle);

  const note = {
    circle,
    border,
    x,
    y,
    number,
    scale: 3,
    animation: null,
    isHit: false,
  };

  const downSpeed = 0.02;

  const animation = setInterval(() => {
    if (note.isHit) return;

    note.scale -= downSpeed;
    border.style.transform = `scale(${note.scale})`;

    if (note.scale <= 1) {
      clearInterval(animation);
      if (circle.parentNode) circle.remove();
      if (border.parentNode) border.remove();

      activeNotes[note.number] = activeNotes[note.number].filter(
        (n) => n !== note
      );

      currentCombo = 0;
    }
  }, 16);

  note.animation = animation;
  activeNotes[note.number].push(note);
}

// ----------------------------------------------------
// (handleHit, checkHit, showHitEffect 등은
//  이전 코드와 모두 동일합니다.)
// ----------------------------------------------------

function handleHit(key) {
  if (activeNotes[key].length === 0) return;
  const targetNote = activeNotes[key].shift();
  checkHit(targetNote);
}

function checkHit(note) {
  if (!note || note.isHit) return;

  note.isHit = true;
  clearInterval(note.animation);

  let resultText = "";
  let point = 0;
  const scale = note.scale;

  if (scale >= 1 && scale < 1.2) {
    resultText = "Perfect";
    point = 200;
  } else if (scale >= 1.2 && scale < 1.5) {
    resultText = "Good";
    point = 100;
  } else {
    resultText = "Miss";
    point = -50;
  }

  if (resultText === "Perfect" || resultText === "Good") {
    currentCombo++;
  } else {
    currentCombo = 0;
  }

  score += point;
  scoreBoard.innerText = `Score: ${score}`;

  showHitEffect(note.x, note.y, resultText, currentCombo);

  if (note.circle.parentNode) note.circle.remove();
  if (note.border.parentNode) note.border.remove();
}

function showHitEffect(x, y, resultText, combo) {
  const shapeDiv = document.createElement("div");
  shapeDiv.style.position = "absolute";
  shapeDiv.style.left = `${x}px`;
  shapeDiv.style.top = `${y}px`;
  shapeDiv.style.width = "50px";
  shapeDiv.style.height = "50px";
  shapeDiv.style.display = "flex";
  shapeDiv.style.alignItems = "center";
  shapeDiv.style.justifyContent = "center";
  shapeDiv.style.color = "white";
  shapeDiv.style.fontWeight = "bold";
  shapeDiv.style.fontSize = "10px";

  if (resultText === "Perfect") {
    shapeDiv.style.backgroundColor = "gold";
    shapeDiv.style.clipPath =
      "polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)";
  } else if (resultText === "Good") {
    shapeDiv.style.backgroundColor = "lightgreen";
    shapeDiv.style.borderRadius = "50%";
  } else {
    shapeDiv.style.backgroundColor = "red";
    shapeDiv.style.clipPath = "polygon(50% 0%, 0% 100%, 100% 100%)";
  }

  shapeDiv.style.transform = "scale(0)";
  shapeDiv.style.transition = "transform 0.3s ease-out, opacity 0.5s ease-out";
  gameArea.appendChild(shapeDiv);

  requestAnimationFrame(() => {
    shapeDiv.style.transform = "scale(1.2)";
  });

  if ((resultText === "Perfect" || resultText === "Good") && combo > 0) {
    const comboTextDiv = document.createElement("div");
    comboTextDiv.style.position = "absolute";
    comboTextDiv.style.left = `${x + 60}px`;
    comboTextDiv.style.top = `${y}px`;
    comboTextDiv.style.height = "50px";
    comboTextDiv.style.display = "flex";
    comboTextDiv.style.alignItems = "center";
    comboTextDiv.style.color = "white";
    comboTextDiv.style.fontWeight = "bold";
    comboTextDiv.style.fontSize = "22px";
    comboTextDiv.style.textShadow = "0 1px 3px rgba(0,0,0,0.7)";
    comboTextDiv.innerText = `${combo} COMBO`;

    comboTextDiv.style.transform = "scale(0)";
    comboTextDiv.style.transition =
      "transform 0.3s ease-out, opacity 0.5s ease-out";
    gameArea.appendChild(comboTextDiv);

    requestAnimationFrame(() => {
      comboTextDiv.style.transform = "scale(1.2)";
    });

    setTimeout(() => {
      comboTextDiv.style.opacity = 0;
      setTimeout(() => comboTextDiv.remove(), 300);
    }, 700);
  }

  setTimeout(() => {
    shapeDiv.style.opacity = 0;
    setTimeout(() => shapeDiv.remove(), 300);
  }, 700);
}

exitBtn.addEventListener("click", backToMenu);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    backToMenu();
    return;
  }

  if (e.key >= "1" && e.key <= "9") {
    if (gameScreen.classList.contains("active")) {
      e.preventDefault();
      handleHit(e.key);
    }
  }
});

function backToMenu() {
  clearInterval(timerInterval);
  clearInterval(gameInterval);

  if (barrageCooldownTimer) {
    clearTimeout(barrageCooldownTimer);
    barrageCooldownTimer = null;
  }
  isBarrageOnCooldown = false;

  bgm.pause();
  bgm.currentTime = 0; // ◀◀◀ BUG FIX: 음악 시간 초기화
  bgm.onloadedmetadata = null; // ◀◀◀ BUG FIX: 리스너 제거

  gameScreen.classList.remove("active");
  mainMenu.classList.add("active");
  gameArea.innerHTML = "";
  currentCombo = 0;
  lastSpawnedCoords = { x: null, y: null };

  activeNotes = {
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
    6: [],
    7: [],
    8: [],
    9: [],
  };
}

function endGame() {
  clearInterval(timerInterval);
  clearInterval(gameInterval);

  if (barrageCooldownTimer) {
    clearTimeout(barrageCooldownTimer);
    barrageCooldownTimer = null;
  }
  isBarrageOnCooldown = false;

  bgm.pause();
  bgm.currentTime = 0; // ◀◀◀ BUG FIX: 음악 시간 초기화
  bgm.onloadedmetadata = null; // ◀◀◀ BUG FIX: 리스너 제거

  gameArea.innerHTML = "";
  currentCombo = 0;
  lastSpawnedCoords = { x: null, y: null };

  activeNotes = {
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
    6: [],
    7: [],
    8: [],
    9: [],
  };

  // ◀◀◀ NEW: 등급 계산 로직 ◀◀◀
  let grade = "D"; // 기본 등급
  let gradeColor = "tomato";

  if (totalNotesSpawned > 0 && score > 0) {
    const maxPossibleScore = totalNotesSpawned * 200;
    const scorePercentage = score / maxPossibleScore;

    if (scorePercentage >= 0.95) {
      // S (95%+)
      grade = "S";
      gradeColor = "gold";
    } else if (scorePercentage >= 0.9) {
      // A (90%+)
      grade = "A";
      gradeColor = "violet";
    } else if (scorePercentage >= 0.8) {
      // B (80%+)
      grade = "B";
      gradeColor = "dodgerblue";
    } else if (scorePercentage >= 0.7) {
      // C (70%+)
      grade = "C";
      gradeColor = "lightgreen";
    }
    // 70% 미만이거나 점수가 0 이하면 D
  }
  // ◀◀◀ NEW: 등급 계산 종료 ◀◀◀

  const endDiv = document.createElement("div");
  endDiv.style.position = "absolute";
  endDiv.style.top = "50%";
  endDiv.style.left = "50%";
  endDiv.style.transform = "translate(-50%, -50%)";
  endDiv.style.textAlign = "center";
  endDiv.style.background = "rgba(0,0,0,0.7)";
  endDiv.style.color = "white";
  endDiv.style.padding = "30px 50px";
  endDiv.style.borderRadius = "20px";
  endDiv.style.fontSize = "24px";
  endDiv.style.fontWeight = "bold";
  endDiv.style.boxShadow = "0 0 20px rgba(255,255,255,0.5)";

  // ◀◀◀ MODIFIED: 등급 표시 HTML 추가 ◀◀◀
  endDiv.innerHTML = `
     <div>고생하셨습니다!</div>
     <div>최종 점수: ${score}</div>
     <div style="font-size: 36px; margin-top: 10px; color: ${gradeColor}; font-weight: bold;">
       등급: ${grade}
     </div>
     <button id="restartBtn" style="
       margin-top:20px; 
       padding:10px 20px; 
       font-size:16px; 
       border:none; 
       border-radius:10px; 
       cursor:pointer; 
       background-color: #6c5ce7;
       color:white;
     ">메인으로 돌아가기</button>
   `;
  gameScreen.appendChild(endDiv);

  document.getElementById("restartBtn").addEventListener("click", () => {
    endDiv.remove();
    gameScreen.classList.remove("active");
    mainMenu.classList.add("active");
  });
}
