/* ==========================================
   THE LAST ROOM
   Roguelike pixel dungeon
========================================== */

const $ = id => document.getElementById(id);

const SIZE = 45;
const VIEW_WIDTH = 15;
const VIEW_HEIGHT = 11;

const TILES = {
  wall: "wall",
  floor: "floor",
  enemy: "enemy",
  treasure: "treasure",
  potion: "potion",
  key: "key",
  exit: "exit",
  puzzle: "puzzle",
  clue: "clue",
  trap: "trap",
  boss: "boss",
  secret: "secret"
};

const TILE_SYMBOLS = {
  wall: " ",
  floor: "",
  enemy: "♟",
  treasure: "◆",
  potion: "♜",
  key: "⚿",
  exit: "⇩",
  puzzle: "?",
  clue: "✦",
  trap: "⌁",
  boss: "☠",
  secret: "◇"
};

const ZONES = [
  { name: "CRIPTA OLVIDADA", boss: "EL CABALLERO HUECO", sprite: "☠", desc: "Un antiguo guerrero protege la entrada a las profundidades." },
  { name: "CATACUMBAS", boss: "LA REINA DE LOS HUESOS", sprite: "♛", desc: "La soberana de los muertos ha despertado." },
  { name: "BOSQUE SUBTERRÁNEO", boss: "EL DEVORADOR", sprite: "♜", desc: "Una criatura enorme se mueve entre las raíces." },
  { name: "SANTUARIO CAÍDO", boss: "EL GUARDIÁN ROTO", sprite: "♜", desc: "Una armadura encantada protege el santuario." },
  { name: "ABISMO", boss: "LA SOMBRA ANTIGUA", sprite: "☠", desc: "Una presencia oscura intenta devorarlo todo." },
  { name: "TRONO DEL VACÍO", boss: "EL ÚLTIMO REY", sprite: "♛", desc: "El dueño de la mazmorra espera al final." }
];

const CHARACTERS = {
  explorer: {
    name: "EXPLORADORA",
    icon: "♟",
    price: 0,
    description: "Revela las casillas cercanas.",
    skill: "Revelar el mapa cercano",
    use: () => { revealNearby(5); message("La exploradora descubre los alrededores."); }
  },
  hacker: {
    name: "CARTÓGRAFA",
    icon: "⌖",
    price: 45,
    description: "Revela todo el piso.",
    skill: "Revelar el piso completo",
    use: () => { revealWholeFloor(); message("El mapa completo ha sido revelado."); }
  },
  mage: {
    name: "MAGA",
    icon: "♜",
    price: 65,
    description: "Recupera 30 puntos de vida.",
    skill: "Curación mágica",
    use: () => {
      const before = game.health;
      game.health = Math.min(game.maxHealth, game.health + 30);
      if (game.health === before) return message("Ya tienes la vida completa.");
      message("La magia recupera 30 puntos de vida.");
    }
  },
  guardian: {
    name: "GUARDIANA",
    icon: "♙",
    price: 75,
    description: "Bloquea el siguiente golpe.",
    skill: "Escudo protector",
    use: () => {
      game.shieldNextHit = true;
      message("Un escudo mágico te protege del siguiente golpe.");
    }
  },
  shadow: {
    name: "SOMBRA",
    icon: "♞",
    price: 90,
    description: "Potencia tu siguiente ataque.",
    skill: "Golpe sombrío",
    use: () => {
      game.bonusAttack += 15;
      message("Tu siguiente ataque tendrá +15 de daño.");
    }
  }
};

let game = {};
let currentCharacter = localStorage.getItem("lastroom_character") || "explorer";
let unlockedCharacters = JSON.parse(localStorage.getItem("lastroom_unlocked") || '["explorer"]');
let mapZoom = 1;
let showFullMap = false;
let currentPuzzle = null;
let pendingBoss = false;

function saveData() {
  localStorage.setItem("lastroom_coins", game.coins);
  localStorage.setItem("lastroom_character", currentCharacter);
  localStorage.setItem("lastroom_unlocked", JSON.stringify(unlockedCharacters));
}

function log(text) {
  const p = document.createElement("p");
  p.textContent = text;
  $("gameLog").prepend(p);

  while ($("gameLog").children.length > 35) {
    $("gameLog").lastElementChild.remove();
  }
}

function message(text) {
  $("gameMessage").textContent = text;
  log(text);
}

function resetGame() {
  game = {
    started: false,
    floor: 1,
    x: 22,
    y: 22,
    health: 100,
    maxHealth: 100,
    energy: 50,
    maxEnergy: 50,
    attack: 10,
    bonusAttack: 0,
    defense: 5,
    level: 1,
    xp: 0,
    coins: Number(localStorage.getItem("lastroom_coins") || 0),
    keys: 0,
    potions: 2,
    clues: [],
    map: [],
    enemy: null,
    boss: null,
    bossPhase: 1,
    bossDefeated: [],
    shieldNextHit: false,
    revealed: [],
    roomName: "HABITACIÓN INICIAL",
    defeated: false,
    solved: [],
    treasuresFound: 0,
    infinite: false,
    turn: 0,
    inventory: ["🧪", "⚿"]
  };

  currentPuzzle = null;
  pendingBoss = false;
  showFullMap = false;
  $("floor").textContent = "1";
  $("gameLog").innerHTML = "<p>La aventura está por comenzar...</p>";
  $("puzzleText").textContent = "Todavía no has encontrado ningún acertijo.";
  $("puzzleOptions").innerHTML = "";
  $("dungeonMap").innerHTML = `
    <div class="intro-screen">
      <div class="intro-symbol">▣</div>
      <h2>THE LAST ROOM</h2>
      <p>SEIS ZONAS. TREINTA PISOS. UN ÚLTIMO SECRETO.</p>
      <button id="startGame" class="pixel-button start-button">ENTRAR A LA MAZMORRA</button>
    </div>`;
  $("startGame").addEventListener("click", startGame);

  updateStats();
  renderInventory();
  renderCharacterShop();
}

function updateStats() {
  $("floor").textContent = game.floor;
  $("healthText").textContent = `${game.health} / ${game.maxHealth}`;
  $("energyText").textContent = `${game.energy} / ${game.maxEnergy}`;
  $("healthBar").style.width = `${Math.max(0, game.health / game.maxHealth * 100)}%`;
  $("energyBar").style.width = `${Math.max(0, game.energy / game.maxEnergy * 100)}%`;
  $("attack").textContent = game.attack + game.bonusAttack;
  $("defense").textContent = game.defense;
  $("level").textContent = game.level;
  $("coins").textContent = game.coins;
  $("xp").textContent = game.xp;

  $("heroName").textContent = CHARACTERS[currentCharacter].name;
  $("heroAvatar").textContent = CHARACTERS[currentCharacter].icon;

  const zoneIndex = Math.min(5, Math.floor((game.floor - 1) / 5));
  $("zoneLabel").textContent = game.floor > 30
    ? "MODO INFINITO"
    : `ZONA ${["I","II","III","IV","V","VI"][zoneIndex]}`;

  $("shopCoins").textContent = game.coins;
}

function renderCharacterShop() {
  const container = $("characterCards");
  container.innerHTML = "";

  Object.entries(CHARACTERS).forEach(([id, character]) => {
    const unlocked = unlockedCharacters.includes(id);
    const selected = currentCharacter === id;

    const card = document.createElement("div");
    card.className = "character-card";
    card.innerHTML = `
      <div style="font-size:32px">${character.icon}</div>
      <h3>${character.name}</h3>
      <p>${character.description}</p>
      <p>HABILIDAD: ${character.skill}</p>
      <p>${character.price === 0 ? "PERSONAJE INICIAL" : `PRECIO: ${character.price} MONEDAS`}</p>
      <button class="pixel-button ${selected ? "secondary" : ""}">
        ${selected ? "SELECCIONADO" : unlocked ? "ELEGIR" : "DESBLOQUEAR"}
      </button>
    `;

    card.querySelector("button").addEventListener("click", () => {
      if (selected) return;

      if (unlocked) {
        currentCharacter = id;
        localStorage.setItem("lastroom_character", id);
        updateStats();
        renderCharacterShop();
        message(`Ahora juegas como ${character.name}.`);
        return;
      }

      if (game.coins < character.price) {
        message("No tienes suficientes monedas.");
        return;
      }

      game.coins -= character.price;
      unlockedCharacters.push(id);
      currentCharacter = id;
      saveData();
      updateStats();
      renderCharacterShop();
      message(`${character.name} se ha unido a tu aventura.`);
    });

    container.appendChild(card);
  });
}

function addSpecial(coins, xp) {
  game.coins += coins;
  game.xp += xp;
  checkLevel();
  saveData();
  updateStats();
}

function useCharacterSkill() {
  if (!game.started || game.defeated) return;
  if (game.energy < 20) return message("No tienes suficiente energía.");

  game.energy -= 20;
  CHARACTERS[currentCharacter].use();
  updateStats();
  renderMap();
}

function revealNearby(radius = 3) {
  for (let y = game.y - radius; y <= game.y + radius; y++) {
    for (let x = game.x - radius; x <= game.x + radius; x++) {
      if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) {
        game.revealed[y][x] = true;
      }
    }
  }
}

function revealWholeFloor() {
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) game.revealed[y][x] = true;
  }
  renderMap();
}

function createMap() {
  game.map = Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => ({ type: "wall", seen: false, used: false }))
  );

  game.revealed = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));

  const rooms = [];
  const roomCount = 13;

  for (let i = 0; i < roomCount; i++) {
    const w = 5 + Math.floor(Math.random() * 5);
    const h = 5 + Math.floor(Math.random() * 5);
    const x = 2 + Math.floor(Math.random() * (SIZE - w - 4));
    const y = 2 + Math.floor(Math.random() * (SIZE - h - 4));

    const room = { x, y, w, h, cx: Math.floor(x + w / 2), cy: Math.floor(y + h / 2) };

    carveRoom(room);
    if (rooms.length) {
      const previous = rooms[rooms.length - 1];
      if (Math.random() > .5) {
        carveHorizontal(previous.cx, room.cx, previous.cy);
        carveVertical(previous.cy, room.cy, room.cx);
      } else {
        carveVertical(previous.cy, room.cy, previous.cx);
        carveHorizontal(previous.cx, room.cx, room.cy);
      }
    }
    rooms.push(room);
  }

  game.x = rooms[0].cx;
  game.y = rooms[0].cy;

  const openCells = [];
  for (let y = 1; y < SIZE - 1; y++) {
    for (let x = 1; x < SIZE - 1; x++) {
      if (game.map[y][x].type === "floor" && !(x === game.x && y === game.y)) {
        openCells.push({ x, y });
      }
    }
  }

  function place(type, count) {
    for (let i = 0; i < count && openCells.length; i++) {
      const index = Math.floor(Math.random() * openCells.length);
      const pos = openCells.splice(index, 1)[0];
      game.map[pos.y][pos.x] = { type, seen: false, used: false };
    }
  }

  const isBossFloor = game.floor <= 30 && game.floor % 5 === 0;

  place("enemy", Math.min(7 + Math.floor(game.floor / 3), 17));
  place("treasure", 5);
  place("potion", 3);
  place("key", 2);
  place("puzzle", 4);
  place("clue", 4);
  place("trap", 3);
  place("secret", 2);

  if (!isBossFloor) {
    place("exit", 1);
  }

  if (isBossFloor) {
    const bossRoom = rooms[rooms.length - 1];
    game.map[bossRoom.cy][bossRoom.cx] = { type: "boss", seen: false, used: false };
    game.boss = null;
  }

  revealNearby(3);
  renderMap();
  renderMiniMap();
}

function carveRoom(room) {
  for (let y = room.y; y < room.y + room.h; y++) {
    for (let x = room.x; x < room.x + room.w; x++) {
      game.map[y][x] = { type: "floor", seen: false, used: false };
    }
  }
}

function carveHorizontal(x1, x2, y) {
  for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) {
    game.map[y][x] = { type: "floor", seen: false, used: false };
  }
}

function carveVertical(y1, y2, x) {
  for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) {
    game.map[y][x] = { type: "floor", seen: false, used: false };
  }
}

function renderMap() {
  if (!game.started) return;

  const map = $("dungeonMap");
  map.innerHTML = "";

  const startX = showFullMap ? 0 : Math.max(0, Math.min(SIZE - VIEW_WIDTH, game.x - Math.floor(VIEW_WIDTH / 2)));
  const startY = showFullMap ? 0 : Math.max(0, Math.min(SIZE - VIEW_HEIGHT, game.y - Math.floor(VIEW_HEIGHT / 2)));
  const width = showFullMap ? SIZE : VIEW_WIDTH;
  const height = showFullMap ? SIZE : VIEW_HEIGHT;

  map.style.gridTemplateColumns = `repeat(${width}, 32px)`;
  map.style.gridAutoRows = "32px";
  map.style.transform = `scale(${mapZoom})`;

  for (let y = startY; y < startY + height; y++) {
    for (let x = startX; x < startX + width; x++) {
      const cell = game.map[y][x];
      const tile = document.createElement("div");
      const isPlayer = x === game.x && y === game.y;
      const visible = game.revealed[y][x];

      tile.className = "map-tile " + (visible ? cell.type : "hidden");

      if (isPlayer) {
        tile.classList.add("player");
        tile.textContent = "♟";
      } else if (visible) {
        tile.textContent = TILE_SYMBOLS[cell.type] || "";
      }

      map.appendChild(tile);
    }
  }

  $("roomName").textContent = game.roomName;
  $("roomType").textContent = game.boss ? "COMBATE CONTRA JEFE" : "EXPLORACIÓN";
  renderMiniMap();
}

function renderMiniMap() {
  const mini = $("miniMap");
  if (!mini || !game.revealed.length) return;

  mini.innerHTML = "";
  const radius = 4;

  for (let y = game.y - radius; y <= game.y + radius; y++) {
    for (let x = game.x - radius; x <= game.x + radius; x++) {
      const cell = document.createElement("div");
      cell.className = "mini-cell";

      if (x === game.x && y === game.y) cell.classList.add("me");
      else if (game.revealed[y]?.[x]) cell.classList.add("seen");

      mini.appendChild(cell);
    }
  }
}

function startGame() {
  if (game.started) return;

  game.started = true;
  createMap();
  updateStats();
  message("Has entrado en la mazmorra. Encuentra las escaleras.");
  $("dungeonMap").focus?.();
}

function setupMapControls() {
  $("startGame")?.addEventListener("click", startGame);

  $("fullMapBtn").addEventListener("click", () => {
    showFullMap = !showFullMap;
    renderMap();
    message(showFullMap ? "Mostrando el mapa completo." : "Volviendo a la vista de exploración.");
  });

  $("zoomInBtn").addEventListener("click", () => {
    mapZoom = Math.min(1.5, mapZoom + .1);
    $("zoomLevel").textContent = `${Math.round(mapZoom * 100)}%`;
    renderMap();
  });

  $("zoomOutBtn").addEventListener("click", () => {
    mapZoom = Math.max(.6, mapZoom - .1);
    $("zoomLevel").textContent = `${Math.round(mapZoom * 100)}%`;
    renderMap();
  });

  $("expandMapBtn")?.addEventListener("click", () => {
    showFullMap = !showFullMap;
    renderMap();
  });
}

function move(dx, dy) {
  if (!game.started || game.defeated || game.enemy || game.boss || currentPuzzle) return;

  const nx = game.x + dx;
  const ny = game.y + dy;

  if (nx < 0 || nx >= SIZE || ny < 0 || ny >= SIZE) return;
  const cell = game.map[ny][nx];

  if (cell.type === "wall") return;

  game.x = nx;
  game.y = ny;
  game.turn++;

  revealNearby(3);
  exploreCell(cell);
  updateStats();
  renderMap();
}

function exploreCell(cell) {
  if (cell.used) return;

  cell.used = true;

  switch (cell.type) {
    case "enemy":
      spawnEnemy();
      break;

    case "boss":
      beginBoss();
      break;

    case "treasure": {
      const reward = 10 + Math.floor(Math.random() * 16) + game.floor;
      addSpecial(reward, 12);
      game.treasuresFound++;
      message(`Encontraste un cofre con ${reward} monedas.`);
      break;
    }

    case "potion":
      game.potions++;
      game.inventory.push("🧪");
      message("Encontraste una poción.");
      renderInventory();
      break;

    case "key":
      game.keys++;
      game.inventory.push("⚿");
      message("Encontraste una llave.");
      renderInventory();
      break;

    case "puzzle":
      generatePuzzle();
      break;

    case "clue":
      findClue();
      break;

    case "trap": {
      const damage = 5 + Math.floor(game.floor * 1.2);
      game.health -= damage;
      message(`¡Trampa! Pierdes ${damage} puntos de vida.`);
      if (game.health <= 0) endGame(false);
      break;
    }

    case "secret":
      addSpecial(15 + game.floor, 15);
      message("¡Encontraste una habitación secreta con un tesoro!");
      break;

    case "exit":
      nextFloor();
      break;

    default:
      message("La habitación está en silencio...");
  }
}

function findClue() {
  const clues = [
    "Las paredes antiguas guardan secretos.",
    "No todos los caminos conducen a una salida.",
    "Los guardianes protegen las zonas más profundas.",
    "Una llave puede abrir el camino hacia otro piso.",
    "Las sombras esconden habitaciones secretas."
  ];

  const clue = clues[Math.floor(Math.random() * clues.length)];
  game.clues.push(clue);
  addSpecial(5, 5);
  message("Encontraste una inscripción: " + clue);
}

function spawnEnemy() {
  const enemies = [
    { name: "ESQUELETO", icon: "♟", hp: 25, attack: 8, reward: 12, xp: 12 },
    { name: "GOLEM OSCURO", icon: "♜", hp: 38, attack: 10, reward: 18, xp: 17 },
    { name: "ARAÑA SOMBRÍA", icon: "♞", hp: 20, attack: 12, reward: 15, xp: 15 },
    { name: "GUERRERO CAÍDO", icon: "♛", hp: 32, attack: 11, reward: 20, xp: 20 }
  ];

  const enemy = { ...enemies[Math.floor(Math.random() * enemies.length)] };
  const scale = 1 + Math.max(0, game.floor - 1) * .13;

  enemy.hp = Math.round(enemy.hp * scale);
  enemy.maxHp = enemy.hp;
  enemy.attack = Math.round(enemy.attack * (1 + Math.max(0, game.floor - 1) * .06));

  game.enemy = enemy;
  message(`¡${enemy.name} te bloquea el camino! Pulsa ESPACIO para atacar.`);
  renderMap();
}

function attackEnemy() {
  if (!game.started || game.defeated) return;

  const target = game.boss || game.enemy;
  if (!target) return message("No hay ningún enemigo delante.");

  let damage = game.attack + game.bonusAttack + Math.floor(Math.random() * 6);
  game.bonusAttack = 0;

  if (game.boss) {
    if (game.bossPhase === 2) damage = Math.round(damage * .85);
    if (game.bossPhase === 3) damage = Math.round(damage * .75);
  }

  target.hp -= damage;
  message(`¡Golpeas a ${target.name} y causas ${damage} de daño!`);

  if (game.boss) {
    updateBossHealth();
    if (target.hp <= 0) {
      defeatBoss();
      return;
    }
    updateBossPhase();
  } else if (target.hp <= 0) {
    defeatEnemy();
    return;
  }

  enemyTurn();
  updateStats();
  renderMap();
}

function enemyTurn() {
  const target = game.boss || game.enemy;
  if (!target || game.defeated) return;

  let damage = Math.max(1, target.attack - game.defense + Math.floor(Math.random() * 4));

  if (game.boss) {
    if (game.bossPhase === 2) damage += 3;
    if (game.bossPhase === 3) damage += 5;
  }

  if (game.shieldNextHit) {
    game.shieldNextHit = false;
    message("¡Tu escudo bloqueó el ataque!");
    return;
  }

  game.health -= damage;
  message(`${target.name} te golpea. Pierdes ${damage} de vida.`);

  if (game.health <= 0) {
    game.health = 0;
    endGame(false);
  }
}

function defeatEnemy() {
  const enemy = game.enemy;
  game.enemy = null;

  addSpecial(enemy.reward, enemy.xp);
  message(`¡${enemy.name} derrotado! +${enemy.reward} monedas.`);
  updateStats();
  renderMap();
}

function checkLevel() {
  while (game.xp >= game.level * 40) {
    game.xp -= game.level * 40;
    game.level++;
    game.maxHealth += 10;
    game.health = Math.min(game.maxHealth, game.health + 20);
    game.attack += 2;
    game.defense += 1;
    message(`¡SUBISTE AL NIVEL ${game.level}! Tus estadísticas mejoraron.`);
  }
}

function generatePuzzle() {
  const puzzles = [
    { q: "¿Qué tiene llaves pero no abre puertas?", a: ["Un piano", "Un cofre", "Una espada"], correct: 0 },
    { q: "Cuanto más quitas, más grande se vuelve. ¿Qué es?", a: ["Una sombra", "Un agujero", "Una montaña"], correct: 1 },
    { q: "¿Qué siempre está delante de ti, pero no puedes verlo?", a: ["El futuro", "El pasado", "La noche"], correct: 0 },
    { q: "¿Qué se rompe sin tocarlo?", a: ["Una piedra", "Una promesa", "Una llave"], correct: 1 },
    { q: "¿Qué tiene ciudades, pero no casas?", a: ["Un mapa", "Un espejo", "Un libro"], correct: 0 }
  ];

  currentPuzzle = puzzles[Math.floor(Math.random() * puzzles.length)];
  $("puzzleText").textContent = currentPuzzle.q;
  $("puzzleOptions").innerHTML = "";

  currentPuzzle.a.forEach((answer, index) => {
    const button = document.createElement("button");
    button.textContent = answer;
    button.addEventListener("click", () => solvePuzzle(index));
    $("puzzleOptions").appendChild(button);
  });

  message("Has encontrado un acertijo. Resuélvelo para obtener una recompensa.");
}

function solvePuzzle(answer) {
  if (!currentPuzzle) return;

  if (answer === currentPuzzle.correct) {
    addSpecial(20, 25);
    message("¡Respuesta correcta! El acertijo te recompensa.");
  } else {
    game.health -= 8;
    message("Respuesta incorrecta. El mecanismo te causa 8 de daño.");
    if (game.health <= 0) {
      endGame(false);
      return;
    }
  }

  currentPuzzle = null;
  $("puzzleText").textContent = "Acertijo resuelto. Sigue explorando.";
  $("puzzleOptions").innerHTML = "";
  updateStats();
}

function beginBoss() {
  const zoneIndex = Math.min(5, Math.floor((game.floor - 1) / 5));
  const zone = ZONES[zoneIndex];

  game.boss = {
    name: zone.boss,
    icon: zone.sprite,
    hp: 100 + game.floor * 12,
    maxHp: 100 + game.floor * 12,
    attack: 13 + Math.floor(game.floor * .8),
    phase: 1
  };

  game.bossPhase = 1;

  $("bossName").textContent = zone.boss;
  $("bossSprite").textContent = zone.sprite;
  $("bossDescription").textContent = zone.desc;
  $("bossHealthText").textContent = `${game.boss.hp} / ${game.boss.maxHp}`;
  $("bossHealthBar").style.width = "100%";
  $("bossOverlay").classList.add("show");

  pendingBoss = true;
  message(`¡Un jefe protege el piso ${game.floor}!`);
}

function updateBossHealth() {
  if (!game.boss) return;
  const percent = Math.max(0, game.boss.hp / game.boss.maxHp * 100);
  $("bossHealthBar").style.width = percent + "%";
  $("bossHealthText").textContent = `${Math.max(0, game.boss.hp)} / ${game.boss.maxHp}`;
}

function updateBossPhase() {
  if (!game.boss) return;

  const percent = game.boss.hp / game.boss.maxHp;

  if (percent <= .3 && game.bossPhase < 3) {
    game.bossPhase = 3;
    game.boss.attack += 5;
    message("¡FASE FINAL! El jefe desata todo su poder.");
  } else if (percent <= .6 && game.bossPhase < 2) {
    game.bossPhase = 2;
    game.boss.attack += 3;
    message("¡El jefe entra en su segunda fase!");
  }
}

function defeatBoss() {
  const defeatedFloor = game.floor;
  const reward = 80 + game.floor * 4;

  game.boss = null;
  game.bossDefeated.push(defeatedFloor);
  $("bossOverlay").classList.remove("show");

  addSpecial(reward, 100);
  game.keys = Math.max(game.keys, 1);

  message(`¡JEFE DERROTADO! Has ganado ${reward} monedas y una llave.`);
  game.health = Math.min(game.maxHealth, game.health + 25);
  game.energy = game.maxEnergy;
  updateStats();
  renderMap();

  if (game.floor === 30) {
    setTimeout(() => {
      if (game.defeated) return;
      const continueInfinite = confirm(
        "¡Has derrotado al jefe final!\n\nHas desbloqueado el MODO INFINITO.\n\n¿Quieres continuar explorando?"
      );

      if (continueInfinite) {
        game.infinite = true;
        nextFloor(true);
      } else {
        endGame(true);
      }
    }, 250);
  } else {
    nextFloor(true);
  }
}

function nextFloor(bossReward = false) {
  if (game.defeated) return;

  if (!bossReward && game.floor % 5 === 0 && game.floor <= 30) {
    message("Derrota al jefe para avanzar.");
    return;
  }

  if (!bossReward && game.keys <= 0) {
    message("Necesitas una llave para abrir las escaleras.");
    return;
  }

  if (!bossReward) game.keys--;

  game.floor++;
  game.health = Math.min(game.maxHealth, game.health + 15);
  game.energy = game.maxEnergy;
  game.enemy = null;
  game.boss = null;
  game.bonusAttack = 0;
  currentPuzzle = null;

  if (game.floor > 30) game.infinite = true;

  game.roomName = game.floor > 30
    ? "MAZMORRA INFINITA"
    : ZONES[Math.min(5, Math.floor((game.floor - 1) / 5))].name;

  createMap();
  updateStats();
  message(game.floor > 30
    ? `Piso infinito ${game.floor}. La mazmorra no tiene final...`
    : `Has descendido al piso ${game.floor}.`);
}

function usePotion() {
  if (!game.started || game.defeated) return;
  if (game.potions <= 0) return message("No tienes pociones.");

  if (game.health >= game.maxHealth) return message("Tu vida ya está completa.");

  game.potions--;
  game.health = Math.min(game.maxHealth, game.health + 35);
  message("Has recuperado hasta 35 puntos de vida.");
  updateStats();
  renderInventory();

  if (game.enemy || game.boss) enemyTurn();
}

function renderInventory() {
  const inventory = $("inventory");
  inventory.innerHTML = "";

  const slots = [
    { icon: "🧪", name: "Pociones", count: game.potions },
    { icon: "⚿", name: "Llaves", count: game.keys },
    { icon: "✦", name: "Pistas", count: game.clues.length },
    { icon: "◆", name: "Tesoros", count: game.treasuresFound },
    { icon: "⚔", name: "Ataque", count: game.attack },
    { icon: "♜", name: "Defensa", count: game.defense }
  ];

  slots.forEach(item => {
    const slot = document.createElement("div");
    slot.className = "inventory-slot";
    slot.innerHTML = `${item.icon}<small>${item.count}</small>`;
    slot.title = item.name;
    inventory.appendChild(slot);
  });
}

function inspect() {
  if (!game.started) return message("Primero debes entrar en la mazmorra.");

  if (game.enemy) return message(`${game.enemy.name}: ${game.enemy.hp} puntos de vida.`);
  if (game.boss) return message(`${game.boss.name}: ${game.boss.hp} puntos de vida.`);

  const nearby = [];
  for (let y = game.y - 1; y <= game.y + 1; y++) {
    for (let x = game.x - 1; x <= game.x + 1; x++) {
      if (game.map[y]?.[x]) {
        const type = game.map[y][x].type;
        if (type !== "floor" && type !== "wall") nearby.push(type);
      }
    }
  }

  message(nearby.length
    ? `Observas algo cerca: ${nearby.join(", ")}.`
    : "No observas nada especial cerca.");
}

function interact() {
  if (!game.started) return;

  const cell = game.map[game.y][game.x];

  if (cell.type === "exit") {
    nextFloor();
  } else if (cell.type === "secret") {
    exploreCell(cell);
  } else {
    message("No hay nada con lo que interactuar aquí.");
  }
}

function endGame(victory) {
  game.defeated = true;
  $("endTitle").textContent = victory ? "HAS CONQUISTADO LA MAZMORRA" : "LA AVENTURA TERMINÓ";
  $("endText").textContent = victory
    ? `Has llegado hasta el piso ${game.floor}. ¡El modo infinito queda a tu alcance!`
    : `Has caído en el piso ${game.floor}. Alcanzaste el nivel ${game.level}. Tu siguiente aventura comienza desde cero.`;

  $("endOverlay").classList.add("show");
  saveData();
}

function restartGame() {
  $("endOverlay").classList.remove("show");
  $("bossOverlay").classList.remove("show");

  resetGame();
  message("Una nueva aventura comienza...");
}

function showClues() {
  if (!game.clues.length) return message("Todavía no tienes pistas.");
  message(game.clues.join(" | "));
}

/* ==========================================
   CONTROLES
========================================== */

$("openCharacterShop").addEventListener("click", () => {
  $("characterShop").classList.add("show");
  $("characterShop").setAttribute("aria-hidden", "false");
  renderCharacterShop();
});

$("closeCharacterShop").addEventListener("click", () => {
  $("characterShop").classList.remove("show");
  $("characterShop").setAttribute("aria-hidden", "true");
});

$("bossEnter").addEventListener("click", () => {
  $("bossOverlay").classList.remove("show");
  pendingBoss = false;
  message("¡Comienza la batalla contra el jefe!");
});

$("attackButton").addEventListener("click", attackEnemy);
$("useItemButton").addEventListener("click", usePotion);
$("skillButton").addEventListener("click", useCharacterSkill);
$("inspectButton").addEventListener("click", inspect);
$("interactButton").addEventListener("click", interact);
$("restartButton").addEventListener("click", restartGame);

document.querySelectorAll("[data-move]").forEach(button => {
  button.addEventListener("click", () => {
    const [dx, dy] = button.dataset.move.split(",").map(Number);
    move(dx, dy);
  });
});

document.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();

  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
    event.preventDefault();
  }

  if (key === "arrowup" || key === "w") move(0, -1);
  if (key === "arrowdown" || key === "s") move(0, 1);
  if (key === "arrowleft" || key === "a") move(-1, 0);
  if (key === "arrowright" || key === "d") move(1, 0);

  if (key === " " || key === "j") attackEnemy();
  if (key === "e") inspect();
  if (key === "q") useCharacterSkill();
  if (key === "1") usePotion();
  if (key === "i") $("inventory").classList.toggle("inventory-open");
  if (key === "escape") {
    $("characterShop").classList.remove("show");
    $("bossOverlay").classList.remove("show");
  }
});

resetGame();
setupMapControls();
