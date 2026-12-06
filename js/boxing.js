
/* ==========================================
   MATÍAS BOXING
   PIXEL FIGHTING ENGINE
========================================== */

document.addEventListener("DOMContentLoaded", () => {

  // ========================================
  // ELEMENTOS
  // ========================================

  const menu = document.getElementById("boxingMenu");
  const fight = document.getElementById("boxingFight");

  const canvas = document.getElementById("boxingCanvas");
  const ctx = canvas.getContext("2d");

  const playerHealthBar = document.getElementById("playerHealthBar");
  const enemyHealthBar = document.getElementById("enemyHealthBar");

  const playerHealthText = document.getElementById("playerHealthText");
  const enemyHealthText = document.getElementById("enemyHealthText");

  const timerElement = document.getElementById("fightTimer");
  const roundElement = document.getElementById("roundNumber");

  const announcement = document.getElementById("fightAnnouncement");
  const resultPanel = document.getElementById("fightResult");

  const resultTitle = document.getElementById("fightResultTitle");
  const resultMessage = document.getElementById("fightResultMessage");
   
  // ========================================
// EFECTO CINEMATOGRÁFICO K.O.
// ========================================

const fightStage = document.querySelector(".fight-stage");

const koOverlay = document.createElement("div");
koOverlay.className = "ko-overlay";
koOverlay.hidden = true;

koOverlay.innerHTML = `
  <div class="ko-burst"></div>
  <p class="ko-caption"></p>
  <h2 class="ko-title">K.O.</h2>
  <p class="ko-subtitle"></p>
`;

fightStage.appendChild(koOverlay);

  const enemyNameElement = document.getElementById("enemyName");
  const modeLabel = document.getElementById("fightModeLabel");

  // ========================================
  // ESTADO DEL JUEGO
  // ========================================

  const game = {
    active: false,
    mode: "campaign",
    player: null,
    enemy: null,
    round: 1,
    time: 60,
    running: false,
    lastFrame: 0,
    lastAIAction: 0,
    animationFrame: null,
    timerInterval: null,
    roundInterval: null,
    keys: {},
    buttons: {},
    matchFinished: false,
   survivalWave: 1,
  };

  
  const enemies = [
    {
      name: "SHADOW",
      color: "#8d72ff",
      health: 100,
      speed: 2.1,
      power: 9,
      defense: 1
    },
    {
      name: "BLAZE",
      color: "#ff765d",
      health: 115,
      speed: 2.6,
      power: 11,
      defense: 1.08
    },
    {
      name: "TITAN",
      color: "#67c8ff",
      health: 150,
      speed: 2.3,
      power: 15,
      defense: 1.15
    },
    {
      name: "NOVA",
      color: "#ff78c9",
      health: 165,
      speed: 2.8,
      power: 17,
      defense: 1.2
    },
    {
      name: "PHANTOM",
      color: "#b66bff",
      health: 185,
      speed: 3,
      power: 19,
      defense: 1.25
    },
    {
      name: "ROYAL BEAST",
      color: "#ffd166",
      health: 220,
      speed: 3.1,
      power: 22,
      defense: 1.3
    }
  ];


  // ========================================
  // CREAR LUCHADORES
  // ========================================

  
function createFighter(name, x, color, isPlayer) {
  const stats = isPlayer
    ? boxingSave.stats
    : null;

  const maxHealth = isPlayer
    ? stats.health
    : 100;

  return {
    name,
    x,
    y: 285,
    color,
    isPlayer,
    health: maxHealth,
    maxHealth,
    speed: isPlayer
  ? 3.5 *
    (stats.speed / 100) *
    (boxingSave.unlocked.includes("lightningSpeed") ? 1.2 : 1)
  : 2,
    power: isPlayer
      ? 10 * (stats.power / 100)
      : 9,
    defense: isPlayer
      ? stats.defense / 100
      : 1,
    facing: isPlayer ? 1 : -1,
    attacking: false,
    blocking: false,
    dodging: false,
    actionTimer: 0,
    attackCooldown: 0,
    hitFlash: 0,
    velocityX: 0,
    frame: 0
  };
}

  // ========================================
  // INICIAR PARTIDA
  // ========================================

  function startFight(mode, keepSurvivalWave = false) {
    game.mode = mode;
     if (mode === "survival" && !keepSurvivalWave) {
  game.survivalWave = 1;
}
    game.round = 1;
    game.time = 60;
    game.active = true;
    game.matchFinished = false;

    const trainingScore = Object.values(boxingSave.stats)
  .reduce((total, value) => total + (value - 100), 0);

const difficultyIndex = Math.min(
  enemies.length - 1,
  Math.floor(trainingScore / 40)
);

const availableEnemies = enemies.slice(
  0,
  difficultyIndex + 1
);

const enemyIndex = Math.floor(
  Math.random() * availableEnemies.length
);

const selectedEnemy = availableEnemies[enemyIndex];
     
    game.player = createFighter(
  "MAFER",
  250,
  boxingSave.unlocked.includes("royalOutfit")
    ? "#ffd166"
    : "#ff78c9",
  true
);
    game.enemy = createFighter(
      selectedEnemy.name,
      650,
      selectedEnemy.color,
      false
    );

    game.enemy.maxHealth = selectedEnemy.health;
    game.enemy.health = selectedEnemy.health;
    game.enemy.speed = selectedEnemy.speed;
    game.enemy.power = selectedEnemy.power;
    game.enemy.defense = selectedEnemy.defense || 1;

    if (mode === "survival") {
  const waveMultiplier = 1 + (game.survivalWave - 1) * 0.12;

  game.enemy.maxHealth = Math.round(
    selectedEnemy.health * waveMultiplier
  );

  game.enemy.health = game.enemy.maxHealth;

  game.enemy.speed = selectedEnemy.speed *
    (1 + (game.survivalWave - 1) * 0.025);

  game.enemy.power = selectedEnemy.power *
    (1 + (game.survivalWave - 1) * 0.10);

  game.enemy.defense = (selectedEnemy.defense || 1) *
    (1 + (game.survivalWave - 1) * 0.03);
}

    if (mode === "free") {
      game.enemy.maxHealth = 100;
      game.enemy.health = 100;
    }

    menu.hidden = true;
    fight.hidden = false;
    resultPanel.hidden = true;
    koOverlay.hidden = true;
    koOverlay.classList.remove("ko-show", "ko-win", "ko-lose");
    fightStage.classList.remove("ko-shake");

    enemyNameElement.textContent = selectedEnemy.name;
    modeLabel.textContent = mode === "survival"
  ? "SURVIVAL - WAVE " + game.survivalWave
  : mode.toUpperCase() + " MODE";
    roundElement.textContent = game.round;

    updateHUD();

    announcement.textContent = "ROUND 1";
    announcement.classList.remove("announcement-hidden");

    setTimeout(() => {
      announcement.classList.add("announcement-hidden");
    }, 1500);

    game.lastFrame = 0;
    game.running = true;

    cancelAnimationFrame(game.animationFrame);
    game.animationFrame = requestAnimationFrame(gameLoop);

    startTimer();
  }

  // ========================================
  // BARRAS DE VIDA
  // ========================================

  function updateHUD() {
    if (!game.player || !game.enemy) return;

    const playerPercent =
      (game.player.health / game.player.maxHealth) * 100;

    const enemyPercent =
      (game.enemy.health / game.enemy.maxHealth) * 100;

    playerHealthBar.style.width = playerPercent + "%";
    enemyHealthBar.style.width = enemyPercent + "%";

    playerHealthText.textContent =
      `${Math.ceil(game.player.health)} / ${game.player.maxHealth}`;

    enemyHealthText.textContent =
      `${Math.ceil(game.enemy.health)} / ${game.enemy.maxHealth}`;
  }

  // ========================================
  // TEMPORIZADOR Y RONDAS
  // ========================================

  function startTimer() {
    clearInterval(game.timerInterval);

    timerElement.textContent = game.time;

    game.timerInterval = setInterval(() => {
      if (!game.active || game.matchFinished) return;

      game.time--;
      timerElement.textContent = game.time;

      if (game.time <= 0) {
        endRound();
      }
    }, 1000);
  }

  function endRound() {
    if (!game.active || game.matchFinished) return;

    clearInterval(game.timerInterval);

    if (game.player.health > game.enemy.health) {
      finishFight(true);
      return;
    }

    if (game.enemy.health > game.player.health) {
      finishFight(false);
      return;
    }

    if (game.round < 3) {
      game.round++;
      game.time = 60;

      game.player.health = Math.min(
        game.player.maxHealth,
        game.player.health + 15
      );

      game.enemy.health = Math.min(
        game.enemy.maxHealth,
        game.enemy.health + 15
      );

      roundElement.textContent = game.round;
      announcement.textContent = "ROUND " + game.round;
      announcement.classList.remove("announcement-hidden");

      updateHUD();

      setTimeout(() => {
        if (!game.active) return;
        announcement.classList.add("announcement-hidden");
        startTimer();
      }, 1800);

    } else {
      finishFight(
        game.player.health >= game.enemy.health
      );
    }
  }

  // ========================================
  // MOVIMIENTO DEL JUGADOR
  // ========================================

  function updatePlayer(delta) {
    const player = game.player;
    if (!player || !game.active) return;

    const movement = player.speed * delta / 16.67;

    if (game.keys["a"] || game.keys["arrowleft"] ||
        game.buttons.left) {
      player.x -= movement;
    }

    if (game.keys["d"] || game.keys["arrowright"] ||
        game.buttons.right) {
      player.x += movement;
    }

    player.x = Math.max(75, Math.min(405, player.x));

    player.blocking =
      !!game.keys["l"] || !!game.buttons.block;

    if (player.actionTimer > 0) {
      player.actionTimer -= delta;
    } else {
      player.attacking = false;
      player.dodging = false;
    }

    if (player.attackCooldown > 0) {
      player.attackCooldown -= delta;
    }

    if (player.hitFlash > 0) {
      player.hitFlash -= delta;
    }

    player.facing = player.x < game.enemy.x ? 1 : -1;
  }

  // ========================================
  // INTELIGENCIA ARTIFICIAL
  // ========================================

 
function updateEnemy(delta) {
  const enemy = game.enemy;
  const player = game.player;

  if (!enemy || !player || !game.active) return;

  const distance = Math.abs(player.x - enemy.x);
  const movement = enemy.speed * delta / 16.67;

  // El rival mira hacia Mafer
  enemy.facing = enemy.x > player.x ? -1 : 1;

  // Actualizar animaciones
  if (enemy.actionTimer > 0) {
    enemy.actionTimer -= delta;
  } else {
    enemy.attacking = false;
    enemy.blocking = false;
  }

  if (enemy.attackCooldown > 0) {
    enemy.attackCooldown -= delta;
  }

  if (enemy.hitFlash > 0) {
    enemy.hitFlash -= delta;
  }

  // Acercarse al jugador
  if (distance > 125) {
    enemy.x += movement * enemy.facing;
  }

  // Mantener distancia de combate
  else if (distance < 95) {
    enemy.x -= movement * 0.5 * enemy.facing;
  }

  enemy.x = Math.max(495, Math.min(825, enemy.x));

  // Decisiones de combate
  const now = performance.now();

  const reactionDelay = Math.max(
  350,
  950 - enemy.power * 20
);

if (now - game.lastAIAction > reactionDelay + Math.random() * 250) {
    game.lastAIAction = now;

    if (distance < 155 && enemy.attackCooldown <= 0) {
      const blockChance = Math.min(
  0.4,
  0.15 + ((enemy.defense || 1) - 1) * 0.7
);

if (Math.random() < blockChance) {
        enemy.blocking = true;
        enemy.actionTimer = 550;
      } else {
        enemyPunch();
      }
    }
  }
}

  // ========================================
  // GOLPES DEL JUGADOR
  // ========================================

  function playerPunch(strong = false) {
  const player = game.player;
  const enemy = game.enemy;

  if (!game.active || !player || !enemy) return;
  if (player.attackCooldown > 0) return;
  if (player.blocking || player.dodging) return;

  player.attacking = true;
  player.actionTimer = strong ? 380 : 220;
  player.attackCooldown = strong ? 750 : 350;

  const distance = Math.abs(player.x - enemy.x);

  if (distance < (strong ? 155 : 125)) {
    const gloveBonus = boxingSave.unlocked.includes("goldenGloves") ? 1.15 : 1;
    const fireBonus = boxingSave.unlocked.includes("firePunch") ? 1.35 : 1;
    const specialPower = gloveBonus * fireBonus;

    if (enemy.blocking) {
      enemy.health -= Math.max(
        1,
        Math.round((strong ? 3 : 1) * specialPower / (enemy.defense || 1))
      );
    } else {
      enemy.health -= Math.max(
        1,
        Math.round(
          (strong ? 17 : 9) *
          (boxingSave.stats.power / 100) *
          specialPower /
          (enemy.defense || 1)
        )
      );
    }

    enemy.hitFlash = 160;
    enemy.x += player.facing * (strong ? 17 : 8);

    updateHUD();

    if (enemy.health <= 0) {
      enemy.health = 0;
      updateHUD();
      finishFight(true, true);
    }
  }
}

  // ========================================
  // GOLPE DEL RIVAL
  // ========================================

  function enemyPunch() {
    const enemy = game.enemy;
    const player = game.player;

    if (!game.active || !enemy || !player) return;

    enemy.attacking = true;
    enemy.actionTimer = 300;
    enemy.attackCooldown = 1000;

    const distance = Math.abs(player.x - enemy.x);

    if (distance < 135) {
      if (player.dodging) return;

      if (player.blocking) {
  player.health -= Math.max(
    1,
    Math.round(2 / player.defense)
  );
} else {
  player.health -= Math.max(
    1,
    Math.round((enemy.power || 9) / player.defense)
  );
}
      player.hitFlash = 180;

      updateHUD();

      if (player.health <= 0) {
        player.health = 0;
        updateHUD();
        finishFight(false, true);
      }
    }
  }

  // ========================================
  // ESQUIVAR
  // ========================================

  function dodgePlayer() {
    const player = game.player;

    if (!game.active || !player) return;
    if (player.dodging || player.attackCooldown > 0) return;

    player.dodging = true;
    player.actionTimer = 350;
    player.attackCooldown = 500;

    player.x += player.facing * -45;
    player.x = Math.max(75, Math.min(405, player.x));
  }

  // ========================================
  // DIBUJAR PERSONAJES PIXEL ART
  // ========================================

  function drawFighter(fighter) {
  const x = Math.round(fighter.x);
  const y = fighter.y;
  const facing = fighter.facing;

  ctx.save();
  ctx.translate(x, y);

  if (facing === -1) ctx.scale(-1, 1);

  const flash = fighter.hitFlash > 0;
  const skin = flash ? "#ffffff" : "#f4bd9a";
  const outfit = flash ? "#ffffff" : fighter.color;

  const bossDesigns = {
    "SHADOW KING": {
      main: "#542c9e",
      dark: "#21143e",
      light: "#a98aff",
      detail: "#e1d5ff",
      type: "shadow"
    },
    "BLAZE QUEEN": {
      main: "#d83d38",
      dark: "#70202d",
      light: "#ff9b36",
      detail: "#ffe08a",
      type: "fire"
    },
    "NOVA EMPRESS": {
      main: "#d94cae",
      dark: "#702b83",
      light: "#ff9cdb",
      detail: "#e6d8ff",
      type: "nova"
    },
    "ROYAL CHAMPION": {
      main: "#d49a24",
      dark: "#76501b",
      light: "#ffe17b",
      detail: "#fff2c2",
      type: "royal"
    }
  };

  const boss = !fighter.isPlayer
    ? bossDesigns[fighter.name]
    : null;

  // JEFES ESPECIALES
  if (boss) {
    const main = flash ? "#ffffff" : boss.main;
    const dark = flash ? "#ffffff" : boss.dark;
    const light = flash ? "#ffffff" : boss.light;
    const detail = flash ? "#ffffff" : boss.detail;

    // AURA
    ctx.fillStyle = boss.light + "33";
    ctx.fillRect(-35, -158, 70, 155);

    // CAPA
    ctx.fillStyle = dark;
    ctx.fillRect(-29, -111, 12, 70);
    ctx.fillRect(17, -111, 12, 70);
    ctx.fillRect(-25, -48, 50, 9);

    // PIERNAS
    ctx.fillStyle = dark;
    ctx.fillRect(-19, -43, 16, 36);
    ctx.fillRect(5, -43, 16, 36);

    // BOTAS
    ctx.fillStyle = "#171020";
    ctx.fillRect(-24, -9, 24, 11);
    ctx.fillRect(5, -9, 24, 11);

    // CUERPO
    ctx.fillStyle = main;
    ctx.fillRect(-25, -108, 50, 63);

    // HOMBRERAS
    ctx.fillStyle = light;
    ctx.fillRect(-31, -108, 13, 18);
    ctx.fillRect(18, -108, 13, 18);

    // PECHO
    ctx.fillStyle = detail;
    ctx.fillRect(-8, -101, 16, 25);
    ctx.fillRect(-4, -96, 8, 15);

    // CINTURÓN
    ctx.fillStyle = dark;
    ctx.fillRect(-24, -51, 48, 8);

    ctx.fillStyle = detail;
    ctx.fillRect(-5, -52, 10, 10);

    // CUELLO
    ctx.fillStyle = skin;
    ctx.fillRect(-9, -119, 18, 13);

    // CABEZA
    ctx.fillStyle = skin;
    ctx.fillRect(-18, -151, 36, 34);

    // DETALLES DE CADA JEFE
    if (boss.type === "shadow") {
      // SHADOW KING
      ctx.fillStyle = dark;
      ctx.fillRect(-23, -155, 46, 12);
      ctx.fillRect(-20, -164, 9, 13);
      ctx.fillRect(-4, -170, 9, 19);
      ctx.fillRect(13, -164, 9, 13);

      ctx.fillStyle = light;
      ctx.fillRect(-10, -139, 7, 5);
      ctx.fillRect(5, -139, 7, 5);

      ctx.fillStyle = dark;
      ctx.fillRect(-22, -127, 8, 18);
      ctx.fillRect(14, -127, 8, 18);
    }

    if (boss.type === "fire") {
      // BLAZE QUEEN
      ctx.fillStyle = dark;
      ctx.fillRect(-22, -157, 44, 15);
      ctx.fillRect(-26, -148, 9, 18);
      ctx.fillRect(17, -148, 9, 18);

      ctx.fillStyle = light;
      ctx.fillRect(-17, -169, 9, 18);
      ctx.fillRect(-5, -174, 10, 20);
      ctx.fillRect(9, -168, 9, 18);

      ctx.fillStyle = detail;
      ctx.fillRect(-10, -139, 7, 5);
      ctx.fillRect(5, -139, 7, 5);

      ctx.fillStyle = light;
      ctx.fillRect(-31, -114, 10, 9);
      ctx.fillRect(21, -114, 10, 9);
    }

    if (boss.type === "nova") {
      // NOVA EMPRESS
      ctx.fillStyle = dark;
      ctx.fillRect(-23, -155, 46, 15);
      ctx.fillRect(-25, -145, 8, 25);
      ctx.fillRect(17, -145, 8, 25);

      ctx.fillStyle = light;
      ctx.fillRect(-5, -171, 10, 13);
      ctx.fillRect(-17, -163, 8, 9);
      ctx.fillRect(9, -163, 8, 9);

      ctx.fillStyle = detail;
      ctx.fillRect(-10, -139, 7, 5);
      ctx.fillRect(5, -139, 7, 5);
      ctx.fillRect(-4, -119, 8, 8);
    }

    if (boss.type === "royal") {
      // ROYAL CHAMPION
      ctx.fillStyle = dark;
      ctx.fillRect(-23, -155, 46, 13);

      ctx.fillStyle = light;
      ctx.fillRect(-20, -166, 9, 15);
      ctx.fillRect(-5, -174, 10, 23);
      ctx.fillRect(11, -166, 9, 15);

      ctx.fillStyle = detail;
      ctx.fillRect(-10, -139, 7, 5);
      ctx.fillRect(5, -139, 7, 5);

      ctx.fillStyle = light;
      ctx.fillRect(-31, -108, 13, 10);
      ctx.fillRect(18, -108, 13, 10);
    }

    // BRAZOS Y GUANTES
    ctx.fillStyle = main;

    if (fighter.attacking) {
      ctx.fillRect(20, -106, 38, 17);
      ctx.fillRect(49, -112, 19, 24);

      ctx.fillStyle = detail;
      ctx.fillRect(53, -107, 10, 7);
    } else if (fighter.blocking) {
      ctx.fillRect(7, -126, 18, 23);
      ctx.fillRect(19, -119, 19, 22);
    } else {
      ctx.fillRect(15, -91, 20, 20);
      ctx.fillRect(-35, -91, 20, 20);
    }

    // BRILLO DE ARMADURA
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(-17, -99, 6, 20);
    ctx.fillRect(11, -99, 5, 16);

    ctx.restore();
    return;
  }

  // PERSONAJES NORMALES
  // SOMBRA
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(-30, 10, 60, 8);

  // PIERNAS
  ctx.fillStyle = "#24143d";
  ctx.fillRect(-19, -43, 15, 38);
  ctx.fillRect(5, -43, 15, 38);

  // ZAPATOS
  ctx.fillStyle = "#171020";
  ctx.fillRect(-23, -9, 22, 10);
  ctx.fillRect(5, -9, 22, 10);

  // CUERPO
  ctx.fillStyle = outfit;
  ctx.fillRect(-22, -100, 44, 55);

  // CINTURÓN
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(-21, -50, 42, 7);

  // CUELLO
  ctx.fillStyle = skin;
  ctx.fillRect(-8, -111, 16, 13);

  // CABEZA
  ctx.fillStyle = skin;
  ctx.fillRect(-18, -143, 36, 34);

  // PELO
  ctx.fillStyle = flash ? "#ffffff" : "#291447";
  ctx.fillRect(-20, -149, 40, 13);
  ctx.fillRect(-20, -139, 7, 12);

  // OJOS
  ctx.fillStyle = "#21152d";
  ctx.fillRect(5, -132, 5, 5);

  // GUANTES
  ctx.fillStyle = flash ? "#ffffff" : fighter.color;

  if (fighter.attacking) {
    ctx.fillRect(19, -105, 36, 18);
    ctx.fillRect(45, -109, 17, 22);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(48, -106, 9, 6);
  } else if (fighter.blocking) {
    ctx.fillRect(7, -126, 17, 22);
    ctx.fillRect(19, -119, 17, 22);
  } else {
    ctx.fillRect(15, -91, 19, 19);
    ctx.fillRect(-30, -91, 19, 19);
  }

  // DETALLES
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  ctx.fillRect(-15, -94, 7, 20);

  ctx.restore();
}
   
  // ========================================
  // DIBUJAR ARENA
  // ========================================

  function drawArena() {
    const width = canvas.width;
    const height = canvas.height;

    // FONDO
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#21113b");
    gradient.addColorStop(0.65, "#54245f");
    gradient.addColorStop(1, "#130d20");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // LUCES
    for (let i = 0; i < 6; i++) {
      const lightX = 75 + i * 150;

      ctx.fillStyle = "rgba(255,120,201,0.13)";
      ctx.beginPath();
      ctx.moveTo(lightX - 15, 0);
      ctx.lineTo(lightX + 75, 290);
      ctx.lineTo(lightX + 15, 290);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#ffc2e7";
      ctx.fillRect(lightX, 10, 9, 9);
    }

    // PÚBLICO
    for (let i = 0; i < 60; i++) {
      const crowdX = (i * 53) % width;
      const crowdY = 125 + (i % 4) * 14;

      ctx.fillStyle = i % 2 === 0 ? "#a77bff" : "#ff78c9";
      ctx.fillRect(crowdX, crowdY, 7, 9);
    }

    // CUERDAS DEL RING
    ctx.fillStyle = "#f6b6e6";

    [225, 265, 305].forEach(y => {
      ctx.fillRect(0, y, width, 4);
    });

    // SUELO
    ctx.fillStyle = "#301943";
    ctx.fillRect(0, 310, width, 120);

    ctx.fillStyle = "#a77bff";
    ctx.fillRect(0, 310, width, 5);

    // BALDOSAS
    for (let x = 0; x < width; x += 75) {
      ctx.fillStyle = "rgba(255,255,255,0.04)";
      ctx.fillRect(x, 315, 2, 115);
    }

    // CENTRO
    ctx.fillStyle = "rgba(255,120,201,0.08)";
    ctx.fillRect(390, 320, 120, 70);

    // DECORACIÓN
    ctx.fillStyle = "#ffc2e7";
    ctx.font = "bold 13px monospace";
    ctx.textAlign = "center";
    ctx.fillText("M&M BOXING CHAMPIONSHIP", 450, 55);
  }

  // ========================================
  // BUCLE PRINCIPAL
  // ========================================

  function gameLoop(timestamp) {
    if (!game.running) return;

    const delta = Math.min(
      timestamp - (game.lastFrame || timestamp),
      40
    );

    game.lastFrame = timestamp;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawArena();

    updatePlayer(delta);
    updateEnemy(delta);

    drawFighter(game.player);
    drawFighter(game.enemy);

    game.animationFrame = requestAnimationFrame(gameLoop);
  }

  // ========================================
  // TERMINAR COMBATE
  // ========================================

  function finishFight(playerWon, isKnockout = false) {
  if (game.matchFinished) return;

  game.matchFinished = true;
  game.active = false;
  game.running = false;

  clearInterval(game.timerInterval);
  cancelAnimationFrame(game.animationFrame);

  resultPanel.hidden = true;

  if (isKnockout) {
    koOverlay.querySelector(".ko-caption").textContent =
      playerWon ? "¡VICTORIA!" : "¡DERROTA!";

    koOverlay.querySelector(".ko-subtitle").textContent =
      playerWon
        ? "MAFER DOMINA EL RING"
        : "EL RIVAL GANA EL COMBATE";

    koOverlay.hidden = false;

    koOverlay.classList.add(
      "ko-show",
      playerWon ? "ko-win" : "ko-lose"
    );

    fightStage.classList.remove("ko-shake");
    void fightStage.offsetWidth;
    fightStage.classList.add("ko-shake");

    setTimeout(() => {
  koOverlay.hidden = true;
  resultPanel.hidden = false;
}, 2100);

  } else {
    resultPanel.hidden = false;
  }

  if (playerWon) {
    resultTitle.textContent = "🏆 VICTORIA";

    resultMessage.textContent =
      "¡Increíble combate! Has conquistado la arena.";

    if (game.mode === "champion") {
      const nextWin = (boxingSave.championWins || 0) + 1;

      const defeatedBoss = championBosses.find(
        boss => boss.wins === nextWin
      );

      if (defeatedBoss) {
        resultTitle.textContent = "👑 JEFE DERROTADO";

        resultMessage.textContent = nextWin === 20
          ? "¡DERROTASTE AL ROYAL CHAMPION! ¡ERES LA REINA DEL BOXEO!"
          : "¡Has derrotado a " + defeatedBoss.name +
            "! El campeonato continúa.";
      } else {
        resultMessage.textContent =
          "¡Victoria! Sigue avanzando hacia el próximo jefe.";
      }
    }

    saveReward();

    if (game.mode === "survival") {
      game.survivalWave++;
    }

    if (game.mode === "champion") {
      boxingSave.championWins = Math.min(
        20,
        (boxingSave.championWins || 0) + 1
      );

      saveBoxingData();
      updateChampionDisplay();
    }

  } else {
    resultTitle.textContent = "💜 FIN DEL COMBATE";

    resultMessage.textContent =
      "¡No te rindas! Entrena y vuelve a intentarlo.";
  }
}

  // ========================================
  // RECOMPENSAS
  // ========================================

  function saveReward() {
    try {
      const profile = JSON.parse(
        localStorage.getItem("mm_arcade_profile")
      ) || {
        player: "Mafer",
        level: 1,
        experience: 0,
        coins: 0,
        gamesPlayed: 0,
        achievements: []
      };

      profile.coins = (Number(profile.coins) || 0) + 25;
      profile.experience =
        (Number(profile.experience) || 0) + 30;

      profile.gamesPlayed =
        (Number(profile.gamesPlayed) || 0) + 1;

      localStorage.setItem(
        "mm_arcade_profile",
        JSON.stringify(profile)
      );

    } catch (error) {
      console.warn("No se pudieron guardar las recompensas:", error);
    }
  }

  // ========================================
  // CONTROLES DE TECLADO
  // ========================================

  document.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if ([" ", "arrowleft", "arrowright"].includes(key)) {
      event.preventDefault();
    }

    game.keys[key] = true;

    if (event.repeat || !game.active) return;

    if (key === "j") playerPunch(false);
    if (key === "k") playerPunch(true);
    if (key === " ") dodgePlayer();
  });

  document.addEventListener("keyup", event => {
    game.keys[event.key.toLowerCase()] = false;
  });

  // ========================================
  // BOTONES EN PANTALLA
  // ========================================

  function holdButton(id, action) {
    const button = document.getElementById(id);
    if (!button) return;

    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      game.buttons[action] = true;

      if (action === "quickPunch") playerPunch(false);
      if (action === "strongPunch") playerPunch(true);
      if (action === "dodge") dodgePlayer();
    });

    ["pointerup", "pointerleave", "pointercancel"].forEach(type => {
      button.addEventListener(type, () => {
        game.buttons[action] = false;
      });
    });
  }

  holdButton("leftButton", "left");
  holdButton("rightButton", "right");
  holdButton("quickPunchButton", "quickPunch");
  holdButton("strongPunchButton", "strongPunch");
  holdButton("blockButton", "block");
  holdButton("dodgeButton", "dodge");

  // ========================================
  // SELECCIÓN DE MODOS
  // ========================================

  document.querySelectorAll(".mode-card").forEach(button => {
    button.addEventListener("click", () => {
      startFight(button.dataset.mode);
    });
  });

  // ========================================
  // SALIR Y VOLVER A JUGAR
  // ========================================

  document.getElementById("exitFightButton")
    .addEventListener("click", () => {
      game.active = false;
      game.running = false;

      clearInterval(game.timerInterval);
      cancelAnimationFrame(game.animationFrame);

      fight.hidden = true;
      menu.hidden = false;
    });

  document.getElementById("fightMenuButton")
    .addEventListener("click", () => {
      game.active = false;
      game.running = false;

      clearInterval(game.timerInterval);
      cancelAnimationFrame(game.animationFrame);

      fight.hidden = true;
      menu.hidden = false;
    });

  document.getElementById("rematchButton")
  .addEventListener("click", () => {
    if (game.mode === "survival") {
      startFight("survival", true);
    } else {
      startFight(game.mode);
    }
  });

   
  // ========================================
  // NAVEGACIÓN DEL MENÚ PRINCIPAL
  // ========================================

  const mainMenuSections = [
    document.querySelector(".boxing-intro"),
    document.querySelector(".boxing-arena-preview"),
    document.querySelector(".boxing-modes"),
    document.querySelector(".boxing-features")
  ];

  const trainPanel = document.getElementById("boxingTrainPanel");
  const unlockPanel = document.getElementById("boxingUnlockPanel");
  const championPanel = document.getElementById("boxingChampionPanel");

  function showMainMenu() {
    mainMenuSections.forEach(section => {
      if (section) section.hidden = false;
    });

    trainPanel.hidden = true;
    unlockPanel.hidden = true;
    championPanel.hidden = true;
  }

  function openBoxingPanel(panel) {
    mainMenuSections.forEach(section => {
      if (section) section.hidden = true;
    });

    trainPanel.hidden = panel !== trainPanel;
    unlockPanel.hidden = panel !== unlockPanel;
    championPanel.hidden = panel !== championPanel;
  }

  // FIGHT
  document.getElementById("fightModeButton")
    .addEventListener("click", () => {
      showMainMenu();

      document.querySelector(".boxing-modes")
        .scrollIntoView({ behavior: "smooth", block: "center" });
    });

  // TRAIN
  document.getElementById("trainMenuButton")
    .addEventListener("click", () => {
      openBoxingPanel(trainPanel);
    });

  // UNLOCK
  document.getElementById("unlockMenuButton")
    .addEventListener("click", () => {
      openBoxingPanel(unlockPanel);
    });

  // CHAMPION
  document.getElementById("championMenuButton")
    .addEventListener("click", () => {
      openBoxingPanel(championPanel);
    });

  // BOTONES PARA VOLVER
  document.getElementById("backFromTrain")
    .addEventListener("click", showMainMenu);

  document.getElementById("backFromUnlock")
    .addEventListener("click", showMainMenu);

  document.getElementById("backFromChampion")
    .addEventListener("click", showMainMenu);

  // ========================================
  // SISTEMA CHAMPION - 20 COMBATES
  // ========================================

  const championBosses = [
  {
    wins: 5,
    name: "SHADOW KING",
    health: 160,
    power: 14,
    speed: 2.5,
    defense: 1.25,
    color: "#8d72ff"
  },
  {
    wins: 10,
    name: "BLAZE QUEEN",
    health: 210,
    power: 18,
    speed: 2.8,
    defense: 1.4,
    color: "#ff765d"
  },
  {
    wins: 15,
    name: "NOVA EMPRESS",
    health: 260,
    power: 22,
    speed: 3,
    defense: 1.55,
    color: "#ff78c9"
  },
  {
    wins: 20,
    name: "ROYAL CHAMPION",
    health: 330,
    power: 27,
    speed: 3.3,
    defense: 1.75,
    color: "#ffd166"
  }
];

  function updateChampionDisplay() {
  const wins = Math.min(20, boxingSave.championWins || 0);

  const progress = document.getElementById("championProgress");
  const progressBar = document.getElementById("championProgressBar");
  const startButton = document.getElementById("startChampionButton");

  if (progress) {
    progress.textContent = wins + "/20";
  }

  if (progressBar) {
    progressBar.style.width = (wins / 20 * 100) + "%";
  }

  if (startButton) {
    startButton.textContent = wins >= 20
      ? "CHAMPION COMPLETADO ✓"
      : "COMENZAR COMBATE " + (wins + 1);

    startButton.disabled = wins >= 20;
  }

  document.querySelectorAll("[data-champion-boss]").forEach(card => {
    const bossWins = Number(card.dataset.championBoss);

    card.classList.toggle("boss-unlocked", wins >= bossWins);
    card.classList.toggle(
      "boss-available",
      wins === bossWins - 1
    );
  });
}

  function startChampionFight() {
    const wins = boxingSave.championWins || 0;

    if (wins >= 20) {
      alert("¡Ya conquistaste el campeonato!");
      return;
    }

    const boss = championBosses.find(item => item.wins === wins + 1);

    startFight("champion");

    if (boss) {
      game.enemy.name = boss.name;
      game.enemy.color = boss.color;
      game.enemy.maxHealth = boss.health;
      game.enemy.health = boss.health;
      game.enemy.power = boss.power;
      game.enemy.speed = boss.speed;
      game.enemy.defense = boss.defense;

      enemyNameElement.textContent = boss.name;
      updateHUD();
    }
  }

  document.getElementById("startChampionButton")
    .addEventListener("click", startChampionFight);
   

  // ========================================
  // SISTEMA DE ENTRENAMIENTO
  // ========================================

  const boxingSaveKey = "matiasBoxingSave";

  function loadBoxingSave() {
    try {
      return JSON.parse(localStorage.getItem(boxingSaveKey)) || {
        stats: {
          health: 100,
          speed: 100,
          power: 100,
          defense: 100
        },
        unlocked: [],
        championWins: 0
      };
    } catch (error) {
      return {
        stats: {
          health: 100,
          speed: 100,
          power: 100,
          defense: 100
        },
        unlocked: [],
        championWins: 0
      };
    }
  }

  function saveBoxingData() {
    localStorage.setItem(
      boxingSaveKey,
      JSON.stringify(boxingSave)
    );
  }

  const boxingSave = loadBoxingSave();
updateChampionDisplay();

  function getBoxingProfile() {
    try {
      return JSON.parse(
        localStorage.getItem("mm_arcade_profile")
      ) || {
        player: "Mafer",
        level: 1,
        experience: 0,
        coins: 0,
        gamesPlayed: 0,
        achievements: []
      };
    } catch (error) {
      return {
        player: "Mafer",
        level: 1,
        experience: 0,
        coins: 0,
        gamesPlayed: 0,
        achievements: []
      };
    }
  }

  function updateTrainingDisplay() {
    document.getElementById("trainingHealth").textContent =
      boxingSave.stats.health;

    document.getElementById("trainingSpeed").textContent =
      boxingSave.stats.speed;

    document.getElementById("trainingPower").textContent =
      boxingSave.stats.power;

    document.getElementById("trainingDefense").textContent =
      boxingSave.stats.defense;

    const profile = getBoxingProfile();

    document.getElementById("boxingCoins").textContent =
      profile.coins || 0;
  }

  document.querySelectorAll("[data-training]").forEach(button => {
    button.addEventListener("click", () => {
      const stat = button.dataset.training;
      const profile = getBoxingProfile();

      const cost = 20;

      if (boxingSave.stats[stat] >= 150) {
        alert("¡Esta habilidad ya alcanzó su nivel máximo!");
        return;
      }

      if ((profile.coins || 0) < cost) {
        alert("¡No tienes suficientes monedas! Gana combates para conseguir más.");
        return;
      }

      profile.coins -= cost;
      boxingSave.stats[stat] += 5;

      localStorage.setItem(
        "mm_arcade_profile",
        JSON.stringify(profile)
      );

      saveBoxingData();
      updateTrainingDisplay();
    });
  });
  // ========================================
  // TIENDA DE DESBLOQUEOS
  // ========================================

  const unlockItems = {
    goldenGloves: {
      name: "GOLDEN GLOVES",
      cost: 100
    },
    firePunch: {
      name: "FIRE PUNCH",
      cost: 150
    },
    lightningSpeed: {
      name: "LIGHTNING SPEED",
      cost: 150
    },
    royalOutfit: {
      name: "ROYAL OUTFIT",
      cost: 200
    }
  };

  boxingSave.unlocked = boxingSave.unlocked || [];

  function updateUnlockDisplay() {
    const profile = getBoxingProfile();

    document.getElementById("boxingCoins").textContent =
      profile.coins || 0;

    document.querySelectorAll("[data-unlock]").forEach(button => {
      const item = unlockItems[button.dataset.unlock];

      if (!item) return;

      const owned = boxingSave.unlocked.includes(
        button.dataset.unlock
      );

      button.textContent = owned
        ? "DESBLOQUEADO ✓"
        : "COMPRAR · " + item.cost + " MONEDAS";

      button.disabled = owned;
    });
  }

  document.querySelectorAll("[data-unlock]").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.unlock;
      const item = unlockItems[id];
      const profile = getBoxingProfile();

      if (!item || boxingSave.unlocked.includes(id)) return;

      if ((profile.coins || 0) < item.cost) {
        alert("¡No tienes suficientes monedas!");
        return;
      }

      profile.coins -= item.cost;
      boxingSave.unlocked.push(id);

      localStorage.setItem(
        "mm_arcade_profile",
        JSON.stringify(profile)
      );

      saveBoxingData();
      updateUnlockDisplay();
      updateTrainingDisplay();

      alert("¡Has desbloqueado " + item.name + "!");
    });
  });

  updateUnlockDisplay();
  updateTrainingDisplay();
  console.log("🥊 MATÍAS BOXING: MOTOR DE COMBATE CARGADO");

});
