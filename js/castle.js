// ======================================
// DEFEND THE CASTLE - MAFER EDITION
// ======================================

let health = 100;
let level = 1;
let coins = 100;
let enemyHealth = 0;
let enemyMaxHealth = 0;
let gameStarted = false;
let selectedDefense = null;
let defending = false;
let specialReady = true;
let enemyPosition = 0;
let enemyAttackCooldown = 0;
let lastShot = 0;
let defenses = [];
let projectiles = [];
let enemy = null;
let gameLoop = null;

const arena = document.getElementById("castleArena");
const enemiesArea = document.getElementById("castleEnemies");
const projectilesArea = document.getElementById("castleProjectiles");
const defensesArea = document.getElementById("castleDefenses");

const healthText = document.getElementById("castleHealth");
const levelText = document.getElementById("castleLevel");
const coinsText = document.getElementById("castleCoins");
const message = document.getElementById("castleMessage");

const enemyHealthFill = document.getElementById("enemyHealthFill");
const enemyHealthText = document.getElementById("enemyHealthText");

const startButton = document.getElementById("startCastleButton");
const attackButton = document.getElementById("attackCastleButton");
const defendButton = document.getElementById("defendCastleButton");
const specialButton = document.getElementById("specialCastleButton");

const defenseTypes = {
  archer: {
    name: "Arquera",
    icon: "🏹",
    cost: 30,
    damage: 12,
    speed: 1400
  },
  cannon: {
    name: "Cañón",
    icon: "💣",
    cost: 50,
    damage: 25,
    speed: 2600
  },
  magic: {
    name: "Magia",
    icon: "🔮",
    cost: 70,
    damage: 35,
    speed: 3200
  }
};

function updateHUD() {
  healthText.textContent = health;
  levelText.textContent = level;
  coinsText.textContent = coins;
}

function updateEnemyHealth() {
  if (!enemy) return;

  const percentage = Math.max(
    0,
    (enemyHealth / enemyMaxHealth) * 100
  );

  enemyHealthFill.style.width = percentage + "%";
  enemyHealthText.textContent =
    Math.max(0, enemyHealth) + " / " + enemyMaxHealth;
}

function createEnemy() {
  enemiesArea.innerHTML = "";

  enemy = document.createElement("div");
  enemy.className = "castle-monster monster-walk";

  enemy.innerHTML = `
    <div class="monster-horn"></div>
    <div class="monster-body"></div>
    <div class="monster-health">
      <div class="monster-health-fill"></div>
    </div>
  `;

  enemiesArea.appendChild(enemy);

  enemyPosition = arena.clientWidth - 100;

  enemyHealth = 40 + level * 20;
  enemyMaxHealth = enemyHealth;
  enemyAttackCooldown = 0;

  updateEnemyHealth();
  drawEnemy();
}

function drawEnemy() {
  if (!enemy) return;

  enemy.style.left = enemyPosition + "px";

  const fill = enemy.querySelector(".monster-health-fill");

  if (fill) {
    fill.style.width =
      Math.max(0, enemyHealth / enemyMaxHealth * 100) + "%";
  }
}

function startGame() {
  if (gameLoop) clearInterval(gameLoop);

  health = 100;
  level = 1;
  coins = 100;
  gameStarted = true;
  defending = false;
  specialReady = true;
  selectedDefense = null;
  defenses = [];
  projectiles = [];

  defensesArea.innerHTML = "";
  projectilesArea.innerHTML = "";

  startButton.textContent = "RESTART GAME";
  specialButton.textContent = "✨ SPECIAL";

  message.textContent = "¡EL MONSTRUO SE ACERCA!";

  createEnemy();
  updateHUD();

  gameLoop = setInterval(updateGame, 50);
}

function updateGame() {
  if (!gameStarted || !enemy) return;

  // Movimiento del monstruo
  if (enemyPosition > 220) {
    enemyPosition -= 0.35 + level * 0.025;
    drawEnemy();
  } else {
    enemyAttackCooldown++;

    if (enemyAttackCooldown >= 30) {
      enemyAttackCooldown = 0;

      const damage = defending
        ? Math.ceil(5 + level / 2)
        : 10 + level * 2;

      health = Math.max(0, health - damage);
      defending = false;

      updateHUD();

      message.textContent =
        "¡EL MONSTRUO ATACA! -" + damage + " VIDA";

      if (health <= 0) {
        endGame();
        return;
      }
    }
  }

  // Disparos automáticos
  defenses.forEach(defense => {
    defense.cooldown += 50;

    const type = defenseTypes[defense.type];

    if (
      defense.cooldown >= type.speed &&
      enemyPosition > defense.x
    ) {
      defense.cooldown = 0;
      shootProjectile(defense.x + 35, type.damage, type.icon);
    }
  });

  // Movimiento de proyectiles
  projectiles.forEach((projectile, index) => {
    projectile.x += 7;

    projectile.element.style.left = projectile.x + "px";

    if (projectile.x >= enemyPosition + 20) {
      damageEnemy(projectile.damage);

      projectile.element.remove();
      projectiles.splice(index, 1);
    }
  });
}

function shootProjectile(x, damage, icon = "🏹") {
  const projectile = document.createElement("div");

  projectile.className = "castle-projectile";
  projectile.textContent = icon === "💣" ? "●" : "◆";

  projectile.style.left = x + "px";
  projectile.style.bottom = "85px";

  projectilesArea.appendChild(projectile);

  projectiles.push({
    x,
    damage,
    element: projectile
  });
}

function damageEnemy(damage) {
  if (!enemy || !gameStarted) return;

  enemyHealth -= damage;

  enemy.classList.remove("castle-hit");
  void enemy.offsetWidth;
  enemy.classList.add("castle-hit");

  updateEnemyHealth();

  if (enemyHealth <= 0) {
    defeatEnemy();
  } else {
    message.textContent =
      "¡IMPACTO! -" + damage + " VIDA DEL MONSTRUO";
  }
}

function defeatEnemy() {
  if (!enemy || !gameStarted) return;

  enemy.remove();
  enemy = null;

  coins += 25 + level * 5;
  updateHUD();

  message.textContent = "¡MONSTRUO DERROTADO!";

  if (level >= 20) {
    gameStarted = false;
    clearInterval(gameLoop);
    enemiesArea.innerHTML = "👑";
    message.textContent = "¡GANASTE! ¡SALVASTE EL REINO!";
    return;
  }

  level++;

  setTimeout(() => {
    if (!gameStarted) return;

    message.textContent =
      "¡NIVEL " + level + "! ¡NUEVO MONSTRUO!";

    createEnemy();
    updateHUD();
  }, 1200);
}

function endGame() {
  gameStarted = false;

  clearInterval(gameLoop);

  if (enemy) {
    enemy.remove();
    enemy = null;
  }

  enemiesArea.innerHTML = "💀";

  message.textContent =
    "¡EL CASTILLO HA CAÍDO! PULSA RESTART GAME.";

  updateHUD();
}

function placeDefense(x) {
  if (!gameStarted || !selectedDefense) return;

  const type = defenseTypes[selectedDefense];

  if (coins < type.cost) {
    message.textContent = "¡NO TIENES SUFICIENTES MONEDAS!";
    return;
  }

  if (x < 210 || x > arena.clientWidth - 100) {
    message.textContent = "¡ELIGE UN ESPACIO LIBRE DEL SUELO!";
    return;
  }

  const occupied = defenses.some(
    defense => Math.abs(defense.x - x) < 55
  );

  if (occupied) {
    message.textContent = "¡ESE ESPACIO YA ESTÁ OCUPADO!";
    return;
  }

  coins -= type.cost;

  const defense = document.createElement("div");

  defense.className = "castle-defense";
  defense.textContent = type.icon;
  defense.style.left = x - 20 + "px";

  defensesArea.appendChild(defense);

  defenses.push({
    x: x - 20,
    type: selectedDefense,
    cooldown: 0,
    element: defense
  });

  message.textContent =
    "¡" + type.name.toUpperCase() + " COLOCADA!";

  selectedDefense = null;
  updateHUD();

  document.querySelectorAll(".defense-option").forEach(button => {
    button.style.outline = "none";
  });
}

// Seleccionar defensas
document.querySelectorAll(".defense-option").forEach(button => {
  button.addEventListener("click", () => {
    if (!gameStarted) {
      message.textContent = "¡PRIMERO INICIA EL JUEGO!";
      return;
    }

    selectedDefense = button.dataset.defense;

    document.querySelectorAll(".defense-option").forEach(option => {
      option.style.outline = "none";
    });

    button.style.outline = "3px solid white";

    message.textContent =
      "¡SELECCIONADO! PULSA EL SUELO PARA COLOCAR.";
  });
});

// Colocar defensas en el suelo
arena.addEventListener("click", event => {
  if (!selectedDefense) return;

  const rect = arena.getBoundingClientRect();
  const x = event.clientX - rect.left;

  placeDefense(x);
});

// Ataque manual
attackButton.addEventListener("click", () => {
  if (!gameStarted || !enemy) return;

  shootProjectile(190, 18, "🏹");
  message.textContent = "¡DISPARO DEL CASTILLO!";
});

// Defensa temporal
defendButton.addEventListener("click", () => {
  if (!gameStarted) return;

  defending = true;
  message.textContent = "¡ESCUDO ACTIVADO!";
});

// Ataque especial
specialButton.addEventListener("click", () => {
  if (!gameStarted || !enemy || !specialReady) return;

  specialReady = false;

  shootProjectile(190, 65, "✨");

  message.textContent = "¡ATAQUE MÁGICO ESPECIAL!";

  specialButton.textContent = "⏳ RECARGANDO";

  setTimeout(() => {
    specialReady = true;
    specialButton.textContent = "✨ SPECIAL";
  }, 5000);
});

// Iniciar
startButton.addEventListener("click", startGame);

updateHUD();
