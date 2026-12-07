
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
let allies = [];
let enemies = [];
let projectiles = [];
let spawnQueue = 0;
let spawnTimer = 0;
let waveDelay = 0;
let defendTimer = 0;
let specialCooldown = 0;
let attackCooldown = 0;
let freezeTimer = 0;
let gameLoop = null;
let score = 0;
let kills = 0;
let bossesDefeated = 0;
let chestsOpened = 0;
let selectedDefense = null;
let selectedMap = "night";
let activePower = "meteor";
let nextId = 1;
let questProgress = 0;
let achievements = new Set();

const unitTypes = {
  archer: {
    name: "Arquera", icon: "🏹", cost: 60,
    health: 65, damage: 13, range: 390,
    cooldown: 850, speed: 8, projectile: "arrow"
  },
  warrior: {
    name: "Guerrero", icon: "⚔️", cost: 75,
    health: 150, damage: 23, range: 90,
    cooldown: 850
  },
  cannon: {
    name: "Cañón", icon: "💣", cost: 110,
    health: 90, damage: 43, range: 540,
    cooldown: 1900, projectile: "cannon"
  },
  mage: {
    name: "Hechicera", icon: "🔮", cost: 95,
    health: 75, damage: 29, range: 470,
    cooldown: 1250, projectile: "magic"
  },
  guardian: {
    name: "Guardián", icon: "🛡️", cost: 130,
    health: 260, damage: 16, range: 95,
    cooldown: 1000
  }
};

const maps = {
  night: {
    name: "Reino nocturno",
    sky: "linear-gradient(#171b4c,#45366e 64%,#5b477c)",
    ground: "#392c50",
    grass: "#a7d56c"
  },
  forest: {
    name: "Bosque encantado",
    sky: "linear-gradient(#123b42,#39745b 64%,#78915c)",
    ground: "#314d35",
    grass: "#a6df6c"
  },
  ice: {
    name: "Reino de hielo",
    sky: "linear-gradient(#15385d,#5685b2 64%,#a3c9dc)",
    ground: "#536e91",
    grass: "#d5f4ff"
  },
  lava: {
    name: "Volcán oscuro",
    sky: "linear-gradient(#35132d,#873b43 64%,#bd603e)",
    ground: "#39252c",
    grass: "#ff9a45"
  }
};

function addStyles() {
  const style = document.createElement("style");
  style.textContent = `
    .castle-extras{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin:15px 0}
    .castle-extra-card{background:#211a3d;border:2px solid #8c58a9;padding:14px;color:white}
    .castle-extra-card h3{color:#ffb4e6;margin-bottom:8px;font-size:14px}
    .castle-extra-card p{font-size:11px;color:#d3c5ec;margin:6px 0}
    .castle-extra-card button,.power-button,.map-select{background:#58366f;color:white;border:2px solid #d07bd3;padding:9px;margin:4px;font-family:inherit;cursor:pointer}
    .castle-extra-card button:disabled{opacity:.4;cursor:not-allowed}
    .power-button.selected{background:#a94cba;border-color:#ffe0fa}
    .castle-unit{cursor:pointer}
    .castle-unit.upgrade-ready{filter:drop-shadow(0 0 7px gold)}
    .castle-boss{filter:drop-shadow(0 0 10px #ff477f)!important}
    .castle-chest{position:absolute;z-index:15;left:50%;top:35%;transform:translate(-50%,-50%);padding:18px;background:#302052;border:3px solid gold;color:#ffe38c;font:bold 14px monospace;cursor:pointer;box-shadow:0 0 25px #ffcf5c}
    .castle-frozen{filter:hue-rotate(150deg) brightness(1.4)}
    .castle-achievement{color:#ffe38c!important}
    .castle-map-row{text-align:center;margin:12px 0}
    @media(max-width:600px){.castle-extras{grid-template-columns:1fr}}
  `;
  document.head.appendChild(style);
}

addStyles();

function createExtras() {
  const extras = document.createElement("section");
  extras.className = "castle-extras";
  extras.innerHTML = `
    <div class="castle-extra-card">
      <h3>🗺️ MAPAS DEL REINO</h3>
      <p>Elige el escenario de tu batalla.</p>
      <select id="castleMapSelect" class="map-select">
        <option value="night">🌙 Reino nocturno</option>
        <option value="forest">🌳 Bosque encantado</option>
        <option value="ice">❄️ Reino de hielo</option>
        <option value="lava">🌋 Volcán oscuro</option>
      </select>
    </div>
    <div class="castle-extra-card">
      <h3>✨ PODERES MÁGICOS</h3>
      <p>Elige tu poder especial. Se recarga con el tiempo.</p>
      <button class="power-button selected" data-power="meteor">☄️ Meteoritos</button>
      <button class="power-button" data-power="lightning">⚡ Rayos</button>
      <button class="power-button" data-power="freeze">❄️ Congelar</button>
      <p id="powerStatus">Poder listo.</p>
    </div>
    <div class="castle-extra-card">
      <h3>📜 MISIÓN ACTUAL</h3>
      <p id="castleQuest">Derrota 10 monstruos.</p>
      <p id="castleQuestProgress">Progreso: 0 / 10</p>
    </div>
    <div class="castle-extra-card">
      <h3>🏆 LOGROS</h3>
      <p id="castleAchievements">Todavía no hay logros.</p>
      <p id="castleBossCount">Jefes derrotados: 0</p>
    </div>
  `;

  document.querySelector(".castle-hud").after(extras);

  $("castleMapSelect").addEventListener("change", event => {
    selectedMap = event.target.value;
    applyMap();
  });

  document.querySelectorAll(".power-button").forEach(button => {
    button.addEventListener("click", () => {
      activePower = button.dataset.power;
      document.querySelectorAll(".power-button")
        .forEach(b => b.classList.toggle("selected", b === button));
      $("powerStatus").textContent = "Poder seleccionado: " + button.textContent;
    });
  });

  $("castleSpecialButton").textContent = "💥 PODER [L]";
}

createExtras();

function applyMap() {
  const map = maps[selectedMap];
  arena.style.background = map.sky;
  const ground = arena.querySelector(".castle-ground");
  ground.style.background = map.ground;
  ground.querySelector(".ground-grass").style.background =
    `repeating-linear-gradient(90deg,${map.grass} 0 18px,#668d49 18px 35px)`;
  status("Mapa: " + map.name);
}

function updateHUD() {
  $("castleHealth").textContent = Math.ceil(castleHealth);
  $("castleCoins").textContent = coins;
  $("castleWave").textContent =
    mode === "story" ? `${wave} / 10` : wave;
  $("castleAllyCount").textContent =
    allies.filter(a => a.health > 0).length;
  $("castleEnemyCount").textContent =
    enemies.filter(e => e.health > 0).length;
  $("castleBossCount").textContent =
    "Jefes derrotados: " + bossesDefeated;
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

  const oldChest = document.querySelector(".castle-chest");
  if (oldChest) oldChest.remove();

  $("monsterHealthFill").style.width = "0%";
  $("monsterHealthText").textContent = "Sin enemigos";
  $("castleShopMessage").textContent = "Elige un defensor para colocarlo en el campo.";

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
  kills = 0;
  bossesDefeated = 0;
  chestsOpened = 0;
  questProgress = 0;
  achievements.clear();
  nextId = 1;

  spawnQueue = 0;
  spawnTimer = 0;
  waveDelay = 0;
  defendTimer = 0;
  specialCooldown = 0;
  attackCooldown = 0;
  freezeTimer = 0;
  selectedDefense = null;

  $("startGameButton").textContent = "REINICIAR PARTIDA ↻";
  arena.scrollLeft = 0;

  updateHUD();
  updateQuest();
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
  spawnTimer = 500;
  waveDelay = 0;

  status(`¡OLEADA ${wave}${mode === "story" ? " DE 10" : ""}! ¡Defiende el castillo!`);
  updateHUD();

  if (wave % 2 === 0) {
    setTimeout(() => {
      if (playing && wave % 2 === 0) showChest();
    }, 1200);
  }
}

function spawnEnemy() {
  const boss = wave % 5 === 0;
  const power = 1 + Math.max(0, wave - 1) * 0.22;

  const types = [
    { icon: "👾", name: "Goblin", health: 65, damage: 7, speed: .8 },
    { icon: "👹", name: "Orco", health: 115, damage: 11, speed: .55 },
    { icon: "💀", name: "Esqueleto", health: 80, damage: 8, speed: 1.05 },
    { icon: "👻", name: "Fantasma", health: 70, damage: 6, speed: 1.2 },
    { icon: "🧟", name: "Zombi", health: 145, damage: 13, speed: .45 }
  ];

  const bosses = [
    { icon: "🐲", name: "DRAGÓN REY", health: 950, damage: 25, speed: .38 },
    { icon: "👑", name: "REY OSCURO", health: 1250, damage: 29, speed: .32 },
    { icon: "🦇", name: "SEÑOR DE LAS SOMBRAS", health: 1450, damage: 32, speed: .42 }
  ];

  const type = boss
    ? bosses[(Math.floor(wave / 5) - 1) % bosses.length]
    : types[Math.floor(Math.random() * types.length)];

  const health = Math.round(type.health * power);
  const element = document.createElement("div");
  element.className = "castle-monster" + (boss ? " castle-boss" : "");
  element.innerHTML = `
    <div class="enemy-health"><div class="enemy-health-fill"></div></div>
    <span>${type.icon}</span>
  `;

  enemiesLayer.appendChild(element);

  const enemy = {
    id: nextId++,
    x: arena.clientWidth - 80 + Math.random() * 20,
    health,
    maxHealth: health,
    damage: type.damage * power,
    speed: type.speed * (1 + Math.max(0, wave - 7) * .07),
    attackTimer: 0,
    shootTimer: 1300 + Math.random() * 1200,
    element,
    name: type.name,
    boss,
    frozen: false
  };

  enemies.push(enemy);
  renderEnemy(enemy);
}

function renderEnemy(enemy) {
  enemy.element.style.left = enemy.x + "px";
  const fill = enemy.element.querySelector(".enemy-health-fill");
  if (fill) fill.style.width = Math.max(0, enemy.health / enemy.maxHealth * 100) + "%";
}

function buyDefense(type) {
  if (!playing) {
    $("castleShopMessage").textContent = "¡Primero comienza una partida!";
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
    button.classList.toggle("selected", button.dataset.defense === type);
  });

  $("castleShopMessage").textContent =
    `Seleccionaste ${data.name}. Haz clic en el campo para colocarlo.`;
}

document.querySelectorAll(".defense-option").forEach(button => {
  button.addEventListener("click", () => buyDefense(button.dataset.defense));
});

function placeAlly(type, x) {
  const data = unitTypes[type];
  coins -= data.cost;

  const element = document.createElement("div");
  element.className = "castle-unit";
  element.innerHTML = `
    <div class="unit-health"><div class="unit-health-fill"></div></div>
    <span>${data.icon}</span>
  `;

  defensesLayer.appendChild(element);

  const ally = {
    id: nextId++,
    type,
    x,
    level: 1,
    health: data.health,
    maxHealth: data.health,
    damage: data.damage,
    range: data.range,
    cooldown: data.cooldown,
    timer: 400,
    element
  };

  element.title = "Clic para mejorar (" + upgradeCost(ally) + " monedas)";
  element.addEventListener("click", event => {
    event.stopPropagation();
    upgradeAlly(ally);
  });

  allies.push(ally);
  renderAlly(ally);
  selectedDefense = null;

  document.querySelectorAll(".defense-option")
    .forEach(button => button.classList.remove("selected"));

  $("castleShopMessage").textContent =
    `${data.name} colocado. ¡Haz clic sobre él para mejorarlo!`;
  updateHUD();
}

function upgradeCost(ally) {
  return 65 * ally.level;
}

function upgradeAlly(ally) {
  if (!playing || ally.health <= 0) return;

  const cost = upgradeCost(ally);
  if (ally.level >= 5) {
    $("castleShopMessage").textContent = "¡Este aliado ya alcanzó el nivel máximo!";
    return;
  }

  if (coins < cost) {
    $("castleShopMessage").textContent = `Necesitas ${cost} monedas para mejorarlo.`;
    return;
  }

  coins -= cost;
  ally.level++;
  ally.maxHealth = Math.round(ally.maxHealth * 1.25);
  ally.health = Math.min(ally.maxHealth, Math.round(ally.health * 1.3));
  ally.damage = Math.round(ally.damage * 1.35);
  ally.range += 20;
  ally.cooldown = Math.max(350, ally.cooldown * .92);

  ally.element.querySelector("span").textContent =
    unitTypes[ally.type].icon + "⭐";
  ally.element.title = `Nivel ${ally.level} · Mejorar: ${upgradeCost(ally)} monedas`;

  renderAlly(ally);
  status(`${unitTypes[ally.type].name} mejorado al nivel ${ally.level}.`);
  createEffect(ally.x, "⭐");
  updateHUD();
}

arena.addEventListener("click", event => {
  if (!playing || !selectedDefense) return;

  const rect = arena.getBoundingClientRect();
  const x = event.clientX - rect.left;

  if (x < 270 || x > arena.clientWidth - 80) {
    $("castleShopMessage").textContent =
      "Coloca tus aliados entre el castillo y la zona enemiga.";
    return;
  }

  if (allies.some(a => Math.abs(a.x - x) < 35 && a.health > 0)) {
    $("castleShopMessage").textContent = "Hay un aliado muy cerca. Elige otro lugar.";
    return;
  }

  if (coins < unitTypes[selectedDefense].cost) {
    $("castleShopMessage").textContent = "¡No tienes suficientes monedas!";
    return;
  }

  placeAlly(selectedDefense, x);
});

function renderAlly(ally) {
  ally.element.style.left = ally.x + "px";
  const fill = ally.element.querySelector(".unit-health-fill");
  if (fill) fill.style.width = Math.max(0, ally.health / ally.maxHealth * 100) + "%";
}

function createProjectile(x, target, damage, kind, owner) {
  const element = document.createElement("div");
  element.className = `castle-projectile ${kind}`;
  projectilesLayer.appendChild(element);

  projectiles.push({
    x, target, damage, kind, owner, element,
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
    kills++;
    questProgress++;
    coins += enemy.boss ? 150 : 22;
    score += enemy.boss ? 500 : 100;

    if (enemy.boss) {
      bossesDefeated++;
      unlockAchievement("Cazajefes");
    }

    createEffect(enemy.x, "💥");
    enemy.element.remove();
    updateQuest();
  }
}

function updateAllies() {
  for (const ally of allies) {
    if (ally.health <= 0) continue;

    ally.timer -= 40;

    const target = enemies
      .filter(e => e.health > 0 && e.x > ally.x - 15)
      .filter(e => e.x - ally.x <= ally.range)
      .sort((a, b) => a.x - b.x)[0];

    if (target && ally.timer <= 0) {
      ally.timer = ally.cooldown;

      if (ally.type === "warrior" || ally.type === "guardian") {
        damageEnemy(target, ally.damage);
      } else {
        createProjectile(ally.x + 20, target, ally.damage,
          unitTypes[ally.type].projectile, "ally");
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

    if (freezeTimer > 0) continue;

    const target = allies
      .filter(a => a.health > 0 && a.x < enemy.x && enemy.x - a.x < 75)
      .sort((a, b) => b.x - a.x)[0];

    if (target) {
      if (enemy.attackTimer <= 0) {
        enemy.attackTimer = 850;
        target.health -= enemy.damage;
        createEffect(target.x, "💥");
      }
    } else if (enemy.x <= 250) {
      if (enemy.attackTimer <= 0) {
        enemy.attackTimer = 1000;
        castleHealth -= enemy.damage * (defendTimer > 0 ? .5 : 1);
        createEffect(220, "💥");
      }
    } else {
      enemy.x -= enemy.speed;
    }

    if (enemy.shootTimer <= 0 && enemy.x > 260) {
      enemy.shootTimer = 2600 + Math.random() * 1000;
      createProjectile(enemy.x - 15, null, enemy.damage * .55, "enemy-shot", "enemy");
    }

    renderEnemy(enemy);
  }

  enemies = enemies.filter(enemy => enemy.health > 0);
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
        .sort((a, b) => b.x - a.x)[0];

      if (target && projectile.x <= target.x) {
        target.health -= projectile.damage;
        createEffect(target.x, "💥");
        projectile.remove = true;
      } else if (projectile.x <= 230) {
        castleHealth -= projectile.damage * (defendTimer > 0 ? .5 : 1);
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
  status("¡Escudo mágico activado! Daño reducido durante 5 segundos.");
  createEffect(220, "🛡️");
}

$("castleDefendButton").addEventListener("click", defendCastle);

function specialAttack() {
  if (!playing || specialCooldown > 0) return;

  specialCooldown = 15000;

  if (activePower === "meteor") {
    enemies.forEach(enemy => {
      if (enemy.health > 0) damageEnemy(enemy, 65);
    });
    status("☄️ ¡Lluvia de meteoritos!");
    createEffect(arena.clientWidth / 2, "☄️");
  }

  if (activePower === "lightning") {
    const targets = enemies.filter(e => e.health > 0)
      .sort((a, b) => a.x - b.x).slice(0, 3);

    targets.forEach(enemy => damageEnemy(enemy, 130));
    status("⚡ ¡Rayos mágicos!");
    targets.forEach(enemy => createEffect(enemy.x, "⚡"));
  }

  if (activePower === "freeze") {
    freezeTimer = 5000;
    enemies.forEach(enemy => {
      enemy.element.classList.add("castle-frozen");
    });
    status("❄️ ¡Todos los monstruos están congelados!");
  }
}

$("castleSpecialButton").addEventListener("click", specialAttack);

function showChest() {
  if (!playing || document.querySelector(".castle-chest")) return;

  const chest = document.createElement("button");
  chest.className = "castle-chest";
  chest.textContent = "🎁 ¡ABRIR COFRE!";
  arena.appendChild(chest);

  chest.addEventListener("click", () => {
    if (!playing) return;

    const reward = 70 + Math.floor(Math.random() * 100);
    coins += reward;
    chestsOpened++;
    chest.remove();

    status(`🎁 ¡Cofre abierto! Ganaste ${reward} monedas.`);
    createEffect(arena.clientWidth / 2, "💰");

    if (chestsOpened >= 3) unlockAchievement("Cazatesoros");
    updateHUD();
  });
}

function updateQuest() {
  const goal = 10;
  $("castleQuest").textContent = "Derrota 10 monstruos.";
  $("castleQuestProgress").textContent = `Progreso: ${Math.min(goal, questProgress)} / ${goal}`;

  if (questProgress >= goal) {
    $("castleQuest").textContent = "¡Misión completada! Recompensa: 150 monedas.";
    if (!achievements.has("Misionera")) {
      coins += 150;
      unlockAchievement("Misionera");
    }
  }
}

function unlockAchievement(name) {
  if (achievements.has(name)) return;
  achievements.add(name);
  $("castleAchievements").textContent = [...achievements].join(" · ");
  $("castleAchievements").classList.add("castle-achievement");
  status("🏆 ¡Nuevo logro: " + name + "!");
}

function finishGame(victory) {
  playing = false;
  clearInterval(gameLoop);
  gameLoop = null;

  if (victory) {
    status(`🏆 ¡VICTORIA! Defendiste el reino. Puntuación: ${score}`);
    unlockAchievement("Salvadora del reino");
    coins += 300;
  } else {
    status(`💔 ¡El castillo cayó! Oleada ${wave}. Puntuación: ${score}`);
  }

  $("startGameButton").textContent = "JUGAR OTRA VEZ ↻";
  updateHUD();
}

function updateGame() {
  if (!playing) return;

  if (spawnQueue > 0) {
    spawnTimer -= 40;

    const aliveCount = enemies.filter(e => e.health > 0).length;
    if (spawnTimer <= 0 && aliveCount < 7) {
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
  if (freezeTimer > 0) {
    freezeTimer -= 40;
    if (freezeTimer <= 0) {
      enemies.forEach(enemy => enemy.element.classList.remove("castle-frozen"));
      status("¡Los monstruos vuelven a moverse!");
    }
  }

  $("powerStatus").textContent = specialCooldown > 0
    ? `Poder recargando: ${Math.ceil(specialCooldown / 1000)} s`
    : "Poder listo. Pulsa L para usarlo.";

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

  if (kills >= 25) unlockAchievement("Cazamonstruos");
  if (wave >= 10 && castleHealth >= 80) unlockAchievement("Defensa perfecta");

  updateHUD();
}

document.addEventListener("keydown", event => {
  if (event.repeat) return;

  const key = event.key.toLowerCase();
  if (key === "j") manualAttack();
  if (key === "k") defendCastle();
  if (key === "l") specialAttack();

  if (key === "f") {
    const target = document.querySelector(".castle-game");
    if (!document.fullscreenElement) {
      target.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }
});

$("castleFullscreenButton")?.addEventListener("click", () => {
  const target = document.querySelector(".castle-game");
  if (!document.fullscreenElement) {
    target.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
});

applyMap();
updateHUD();
