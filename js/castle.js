
const arena = document.getElementById("castleArena");
const defensesLayer = document.getElementById("castleDefenses");
const enemiesLayer = document.getElementById("castleEnemies");
const projectilesLayer = document.getElementById("castleProjectiles");
const effectsLayer = document.getElementById("castleEffects");

const $ = id => document.getElementById(id);

let mode = "story";
let playing = false;
let wave = 0;
let coins = 180;
let castleHealth = 100;
let selectedDefense = null;
let allies = [];
let enemies = [];
let projectiles = [];
let spawnQueue = 0;
let spawnTimer = 0;
let waveDelay = 0;
let defendTimer = 0;
let specialCooldown = 0;
let attackCooldown = 0;
let gameLoop = null;
let score = 0;

const unitTypes = {
  archer: {
    name: "Arquera", icon: "🏹", cost: 60,
    health: 65, damage: 13, range: 390,
    cooldown: 850, speed: 8, projectile: "arrow"
  },
  warrior: {
    name: "Guerrero", icon: "⚔️", cost: 75,
    health: 150, damage: 23, range: 90,
    cooldown: 850, speed: 0
  },
  cannon: {
    name: "Cañón", icon: "💣", cost: 110,
    health: 90, damage: 43, range: 540,
    cooldown: 1900, speed: 5, projectile: "cannon"
  },
  mage: {
    name: "Hechicera", icon: "🔮", cost: 95,
    health: 75, damage: 29, range: 470,
    cooldown: 1250, speed: 7, projectile: "magic"
  },
  guardian: {
    name: "Guardián", icon: "🛡️", cost: 130,
    health: 260, damage: 16, range: 95,
    cooldown: 1000, speed: 0
  }
};

function updateHUD() {
  $("castleHealth").textContent = castleHealth;
  $("castleCoins").textContent = coins;
  $("castleWave").textContent =
    mode === "story" ? `${wave} / 10` : wave;
  $("castleAllyCount").textContent =
    allies.filter(a => a.health > 0).length;
  $("castleEnemyCount").textContent =
    enemies.filter(e => e.health > 0).length;
}

function status(message) {
  $("castleStatus").textContent = message;
}

function chooseMode(newMode) {
  if (playing) return;

  mode = newMode;
  $("storyModeButton").classList.toggle("selected", mode === "story");
  $("survivalModeButton").classList.toggle("selected", mode === "survival");
}

$("storyModeButton").addEventListener("click", () => chooseMode("story"));
$("survivalModeButton").addEventListener("click", () => chooseMode("survival"));

function clearGame() {
  allies = [];
  enemies = [];
  projectiles = [];

  defensesLayer.innerHTML = "";
  enemiesLayer.innerHTML = "";
  projectilesLayer.innerHTML = "";
  effectsLayer.innerHTML = "";

  $("monsterHealthFill").style.width = "0%";
  $("monsterHealthText").textContent = "Sin enemigos";
  $("castleShopMessage").textContent =
    "Elige un defensor para colocarlo en el campo.";

  document.querySelectorAll(".defense-option")
    .forEach(button => button.classList.remove("selected"));
}

function startGame() {
  if (gameLoop) clearInterval(gameLoop);

  clearGame();

  playing = true;
  wave = 0;
  coins = 180;
  castleHealth = 100;
  score = 0;

  spawnQueue = 0;
  spawnTimer = 0;
  waveDelay = 0;
  defendTimer = 0;
  specialCooldown = 0;
  attackCooldown = 0;
  selectedDefense = null;

  $("startGameButton").textContent = "REINICIAR PARTIDA ↻";

  arena.scrollLeft = 0;

  updateHUD();
  nextWave();

  gameLoop = setInterval(updateGame, 40);
}

$("startGameButton").addEventListener("click", startGame);

function nextWave() {
  if (!playing) return;

  if (mode === "story" && wave >= 10) {
    finishGame(true);
    return;
  }

  wave++;
  spawnQueue = Math.min(wave, 7);
  spawnTimer = 0;
  waveDelay = 0;

  status(
    mode === "story"
      ? `¡OLEADA ${wave} DE 10! ¡Defiende el castillo!`
      : `¡OLEADA ${wave}! ¡La supervivencia continúa!`
  );

  updateHUD();
}

function spawnEnemy() {
  const boss = mode === "story" && wave === 10;
  const power = 1 + Math.max(0, wave - 1) * 0.22;

  const types = [
    { icon: "👾", name: "Goblin", health: 65, damage: 7, speed: 0.8 },
    { icon: "👹", name: "Orco", health: 115, damage: 11, speed: 0.55 },
    { icon: "💀", name: "Esqueleto", health: 80, damage: 8, speed: 1.05 },
    { icon: "👻", name: "Fantasma", health: 70, damage: 6, speed: 1.2 },
    { icon: "🧟", name: "Zombi", health: 145, damage: 13, speed: 0.45 }
  ];

  const type = boss
    ? { icon: "🐲", name: "DRAGÓN FINAL", health: 950, damage: 25, speed: 0.38 }
    : types[Math.floor(Math.random() * types.length)];

  const health = Math.round(type.health * power * (boss ? 1 : 1));

  const element = document.createElement("div");
  element.className = "castle-monster";
  element.innerHTML = `
    <div class="enemy-health">
      <div class="enemy-health-fill"></div>
    </div>
    <span>${type.icon}</span>
  `;

  enemiesLayer.appendChild(element);

  const enemy = {
    x: arena.clientWidth - 80 + Math.random() * 20,
    health,
    maxHealth: health,
    damage: type.damage * power,
    speed: type.speed * (1 + Math.max(0, wave - 7) * 0.07),
    attackTimer: 0,
    shootTimer: 1000 + Math.random() * 1800,
    element,
    name: type.name,
    boss
  };

  enemies.push(enemy);
  renderEnemy(enemy);
}

function renderEnemy(enemy) {
  enemy.element.style.left = enemy.x + "px";

  const fill = enemy.element.querySelector(".enemy-health-fill");
  if (fill) {
    fill.style.width =
      Math.max(0, enemy.health / enemy.maxHealth * 100) + "%";
  }
}

function buyDefense(type) {
  if (!playing) {
    $("castleShopMessage").textContent =
      "¡Primero comienza una partida!";
    return;
  }

  const data = unitTypes[type];
  if (!data) return;

  if (coins < data.cost) {
    $("castleShopMessage").textContent = "¡No tienes suficientes monedas!";
    return;
  }

  selectedDefense = type;

  document.querySelectorAll(".defense-option").forEach(button => {
    button.classList.toggle(
      "selected",
      button.dataset.defense === type
    );
  });

  $("castleShopMessage").textContent =
    `Seleccionaste ${data.name}. Haz clic en el campo para colocarlo.`;
}

document.querySelectorAll(".defense-option").forEach(button => {
  button.addEventListener("click", () => {
    buyDefense(button.dataset.defense);
  });
});

arena.addEventListener("click", event => {
  if (!playing || !selectedDefense) return;

  const rect = arena.getBoundingClientRect();
  const x = event.clientX - rect.left;

  if (x < 270 || x > arena.clientWidth - 80) {
    $("castleShopMessage").textContent =
      "Coloca tus aliados entre el castillo y la zona enemiga.";
    return;
  }

  const data = unitTypes[selectedDefense];

  if (coins < data.cost) {
    $("castleShopMessage").textContent = "¡No tienes suficientes monedas!";
    return;
  }

  coins -= data.cost;

  const element = document.createElement("div");
  element.className = "castle-unit";
  element.innerHTML = `
    <div class="unit-health">
      <div class="unit-health-fill"></div>
    </div>
    <span>${data.icon}</span>
  `;

  defensesLayer.appendChild(element);

  const ally = {
    type: selectedDefense,
    x,
    health: data.health,
    maxHealth: data.health,
    damage: data.damage,
    range: data.range,
    cooldown: data.cooldown,
    timer: Math.random() * 300,
    element
  };

  allies.push(ally);
  renderAlly(ally);
  selectedDefense = null;

  document.querySelectorAll(".defense-option")
    .forEach(button => button.classList.remove("selected"));

  $("castleShopMessage").textContent =
    `${data.name} colocado en el campo.`;

  updateHUD();
});

function renderAlly(ally) {
  ally.element.style.left = ally.x + "px";

  const fill = ally.element.querySelector(".unit-health-fill");
  if (fill) {
    fill.style.width =
      Math.max(0, ally.health / ally.maxHealth * 100) + "%";
  }
}

function createProjectile(x, target, damage, kind, owner) {
  const element = document.createElement("div");
  element.className = `castle-projectile ${kind}`;
  projectilesLayer.appendChild(element);

  projectiles.push({
    x,
    target,
    damage,
    kind,
    owner,
    element,
    speed: owner === "enemy" ? -7 : kind === "cannon" ? 5 : 8
  });
}

function createEffect(x, symbol = "💥") {
  const element = document.createElement("div");
  element.className = "castle-effect";
  element.textContent = symbol;
  element.style.left = x + "px";
  element.style.top = "340px";

  effectsLayer.appendChild(element);

  setTimeout(() => element.remove(), 500);
}

function damageEnemy(enemy, damage) {
  if (!enemy || enemy.health <= 0) return;

  enemy.health -= damage;
  createEffect(enemy.x, "✨");

  if (enemy.health <= 0) {
    enemy.health = 0;
    coins += enemy.boss ? 150 : 22;
    score += enemy.boss ? 500 : 100;

    createEffect(enemy.x, "💥");
    enemy.element.remove();
    enemy.element = document.createElement("div");
  }
}

function updateAllies() {
  for (const ally of allies) {
    if (ally.health <= 0) continue;

    ally.timer -= 40;
    const data = unitTypes[ally.type];

    const target = enemies
      .filter(e => e.health > 0 && e.x > ally.x - 15)
      .filter(e => e.x - ally.x <= ally.range)
      .sort((a, b) => a.x - b.x)[0];

    if (target && ally.timer <= 0) {
      ally.timer = ally.cooldown;

      if (ally.type === "warrior" || ally.type === "guardian") {
        damageEnemy(target, ally.damage);
      } else {
        createProjectile(
          ally.x + 20,
          target,
          ally.damage,
          data.projectile,
          "ally"
        );
      }
    }

    renderAlly(ally);
  }

  allies = allies.filter(ally => {
    if (ally.health > 0) return true;

    ally.element.remove();
    createEffect(ally.x, "💫");
    return false;
  });
}

function updateEnemies() {
  for (const enemy of enemies) {
    if (enemy.health <= 0) continue;

    enemy.attackTimer -= 40;
    enemy.shootTimer -= 40;

    const target = allies
      .filter(a => a.health > 0 && a.x < enemy.x)
      .filter(a => enemy.x - a.x < 75)
      .sort((a, b) => enemy.x - a.x - (enemy.x - b.x))[0];

    if (target) {
      if (enemy.attackTimer <= 0) {
        enemy.attackTimer = 850;
        target.health -= enemy.damage;
        createEffect(target.x, "💥");
      }
    } else if (enemy.x <= 250) {
      if (enemy.attackTimer <= 0) {
        enemy.attackTimer = 1000;
        castleHealth -= Math.ceil(enemy.damage);
        if (defendTimer > 0) castleHealth += Math.ceil(enemy.damage * 0.5);
        createEffect(220, "💥");
      }
    } else {
      enemy.x -= enemy.speed;
    }

    if (enemy.shootTimer <= 0 && enemy.x > 260) {
      enemy.shootTimer = 2600 + Math.random() * 1000;
      createProjectile(enemy.x - 15, null, enemy.damage * 0.55, "enemy-shot", "enemy");
    }

    renderEnemy(enemy);
  }

  enemies = enemies.filter(enemy => {
    if (enemy.health > 0) return true;
    return false;
  });
}

function updateProjectiles() {
  for (const projectile of projectiles) {
    projectile.x += projectile.speed;
    projectile.element.style.left = projectile.x + "px";
    projectile.element.style.top = "345px";

    if (projectile.owner === "ally") {
      const target = projectile.target;

      if (target && target.health > 0 && projectile.x >= target.x) {
        damageEnemy(target, projectile.damage);
        projectile.remove = true;
      } else if (!target || target.health <= 0) {
        projectile.remove = true;
      }
    } else {
      const target = allies
        .filter(a => a.health > 0 && a.x < projectile.x)
        .sort((a, b) => projectile.x - a.x - (projectile.x - b.x))[0];

      if (target && projectile.x <= target.x) {
        target.health -= projectile.damage;
        createEffect(target.x, "💥");
        projectile.remove = true;
      } else if (projectile.x <= 230) {
        castleHealth -= Math.ceil(projectile.damage);
        if (defendTimer > 0) castleHealth += Math.ceil(projectile.damage * 0.5);
        createEffect(220, "💥");
        projectile.remove = true;
      }
    }

    if (projectile.x < 0 || projectile.x > arena.clientWidth) {
      projectile.remove = true;
    }
  }

  projectiles = projectiles.filter(projectile => {
    if (!projectile.remove) return true;
    projectile.element.remove();
    return false;
  });
}

function manualAttack() {
  if (!playing || attackCooldown > 0) return;

  attackCooldown = 700;

  const target = enemies
    .filter(e => e.health > 0)
    .sort((a, b) => a.x - b.x)[0];

  if (target) {
    damageEnemy(target, 35);
    status("¡Ataque del castillo!");
  } else {
    status("¡No hay monstruos a los que atacar!");
  }
}

$("castleAttackButton").addEventListener("click", manualAttack);

function defendCastle() {
  if (!playing) return;

  defendTimer = 5000;
  status("¡Escudo mágico activado! El castillo recibe menos daño.");
  createEffect(220, "🛡️");
}

$("castleDefendButton").addEventListener("click", defendCastle);

function specialAttack() {
  if (!playing || specialCooldown > 0) return;

  specialCooldown = 15000;

  for (const enemy of enemies) {
    if (enemy.health > 0) {
      damageEnemy(enemy, 65);
    }
  }

  status("¡PODER ESPECIAL! ¡Explosión mágica!");
  createEffect(900, "🌟");
}

$("castleSpecialButton").addEventListener("click", specialAttack);

function finishGame(victory) {
  playing = false;
  clearInterval(gameLoop);
  gameLoop = null;

  if (victory) {
    status("🏆 ¡VICTORIA! ¡Has defendido el castillo en las 10 oleadas!");
    createEffect(900, "👑");
  } else {
    status(`💔 ¡El castillo cayó! Llegaste a la oleada ${wave}. Puntuación: ${score}`);
  }

  $("startGameButton").textContent = "JUGAR OTRA VEZ ↻";
}

function updateGame() {
  if (!playing) return;

  if (spawnQueue > 0) {
    spawnTimer -= 40;

    if (spawnTimer <= 0) {
      spawnEnemy();
      spawnQueue--;
      spawnTimer = 1100;
    }
  }

  updateAllies();
  updateEnemies();
  updateProjectiles();

  if (defendTimer > 0) defendTimer -= 40;
  if (specialCooldown > 0) specialCooldown -= 40;
  if (attackCooldown > 0) attackCooldown -= 40;

  if (castleHealth <= 0) {
    castleHealth = 0;
    updateHUD();
    finishGame(false);
    return;
  }

  const aliveEnemies = enemies.some(e => e.health > 0);

  if (spawnQueue === 0 && !aliveEnemies) {
    waveDelay += 40;

    if (waveDelay >= 2500) {
      waveDelay = 0;
      coins += 35;
      nextWave();
    }
  }

  const target = enemies
    .filter(e => e.health > 0)
    .sort((a, b) => a.x - b.x)[0];

  if (target) {
    $("monsterHealthFill").style.width =
      Math.max(0, target.health / target.maxHealth * 100) + "%";
    $("monsterHealthText").textContent =
      `${target.name}: ${Math.ceil(target.health)} / ${target.maxHealth}`;
  } else {
    $("monsterHealthFill").style.width = "0%";
    $("monsterHealthText").textContent = "Sin enemigos";
  }

  updateHUD();
  document.addEventListener("keydown", event => {
  if (event.repeat) return;

  const key = event.key.toLowerCase();

  if (key === "j") manualAttack();
  if (key === "k") defendCastle();
  if (key === "l") specialAttack();
});
}

updateHUD();
