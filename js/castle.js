let health = 100;
let level = 1;
let coins = 0;
let enemyHealth = 30;
let enemyDamage = 10;
let defending = false;
let specialReady = true;
let gameStarted = false;

const healthText = document.getElementById("castleHealth");
const levelText = document.getElementById("castleLevel");
const coinsText = document.getElementById("castleCoins");
const enemiesArea = document.getElementById("castleEnemies");
const message = document.getElementById("castleMessage");

const startButton = document.getElementById("startCastleButton");
const attackButton = document.getElementById("attackCastleButton");
const defendButton = document.getElementById("defendCastleButton");
const specialButton = document.getElementById("specialCastleButton");

function updateHUD() {
  healthText.textContent = health;
  levelText.textContent = level;
  coinsText.textContent = coins;
}

function createEnemy() {
  enemiesArea.innerHTML = "";

  const enemy = document.createElement("span");
  enemy.textContent = level < 5 ? "👾" : level < 10 ? "🧟" : "👹";
  enemy.id = "castleEnemy";

  enemiesArea.appendChild(enemy);

  enemyHealth = 30 + level * 12;
  enemyDamage = 5 + level * 2;
}

function startGame() {
  health = 100;
  level = 1;
  coins = 0;
  defending = false;
  specialReady = true;
  gameStarted = true;

  startButton.textContent = "RESTART GAME";
  message.textContent = "¡EL ENEMIGO SE ACERCA!";
  createEnemy();
  updateHUD();
}

function nextLevel() {
  coins += 20 + level * 5;

  if (level >= 20) {
    gameStarted = false;
    enemiesArea.innerHTML = "👑";
    message.textContent = "¡GANASTE! ¡SALVASTE EL REINO!";
    updateHUD();
    return;
  }

  level++;
  message.textContent = "¡NIVEL " + level + "! APARECE UN NUEVO ENEMIGO";
  createEnemy();
  updateHUD();
}

function enemyAttack() {
  if (!gameStarted) return;

  const damage = defending
    ? Math.max(1, Math.floor(enemyDamage / 2))
    : enemyDamage;

  health = Math.max(0, health - damage);
  defending = false;
  updateHUD();

  if (health <= 0) {
    gameStarted = false;
    enemiesArea.innerHTML = "💀";
    message.textContent = "¡EL CASTILLO HA CAÍDO! INTÉNTALO OTRA VEZ.";
    return;
  }

  message.textContent = "¡EL ENEMIGO ATACA! -" + damage + " VIDA";
}

function attackEnemy(power) {
  if (!gameStarted) return;

  enemyHealth -= power;

  if (enemyHealth <= 0) {
    message.textContent = "¡ENEMIGO DERROTADO!";
    nextLevel();
    return;
  }

  message.textContent = "¡GOLPE! VIDA DEL ENEMIGO: " + enemyHealth;
  enemyAttack();
}

startButton.addEventListener("click", startGame);

attackButton.addEventListener("click", () => {
  attackEnemy(15);
});

defendButton.addEventListener("click", () => {
  if (!gameStarted) return;

  defending = true;
  message.textContent = "¡ESCUDO ACTIVADO!";
  enemyAttack();
});

specialButton.addEventListener("click", () => {
  if (!gameStarted || !specialReady) return;

  specialReady = false;
  message.textContent = "¡ATAQUE ESPECIAL!";
  attackEnemy(45);

  setTimeout(() => {
    specialReady = true;
    specialButton.textContent = "✨ SPECIAL";
  }, 5000);

  specialButton.textContent = "⏳ RECARGANDO";
});
