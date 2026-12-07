const mapElement = document.getElementById("dungeonMap");
const messageElement = document.getElementById("gameMessage");
const logElement = document.getElementById("gameLog");

let game = {
  started: false,
  floor: 1,
  x: 1,
  y: 1,
  health: 100,
  maxHealth: 100,
  energy: 50,
  maxEnergy: 50,
  attack: 10,
  defense: 5,
  level: 1,
  xp: 0,
  coins: 0,
  keys: 0,
  potions: 2,
  enemy: null,
  puzzle: null,
  inventory: [],
  map: [],
  roomName: "HABITACIÓN INICIAL",
  defeated: 0
};

const SIZE = 9;

const tiles = {
  wall: "🧱",
  floor: "▫️",
  player: "🧝",
  enemy: "👹",
  treasure: "📦",
  potion: "🧪",
  key: "🗝️",
  exit: "🚪",
  puzzle: "🔮",
  lever: "⚙️",
  trap: "⚠️",
  boss: "👑"
};

function log(text) {
  const p = document.createElement("p");
  p.textContent = "› " + text;
  logElement.prepend(p);

  while (logElement.children.length > 12) {
    logElement.lastChild.remove();
  }
}

function message(text) {
  messageElement.textContent = text;
}

function updateStats() {
  document.getElementById("floor").textContent = game.floor;
  document.getElementById("healthText").textContent =
    `${game.health} / ${game.maxHealth}`;
  document.getElementById("energyText").textContent =
    `${game.energy} / ${game.maxEnergy}`;

  document.getElementById("healthBar").style.width =
    `${Math.max(0, game.health / game.maxHealth * 100)}%`;

  document.getElementById("energyBar").style.width =
    `${Math.max(0, game.energy / game.maxEnergy * 100)}%`;

  document.getElementById("attack").textContent = game.attack;
  document.getElementById("defense").textContent = game.defense;
  document.getElementById("level").textContent = game.level;
  document.getElementById("coins").textContent = game.coins;

  document.getElementById("roomName").textContent = game.roomName;
}

function createMap() {
  game.map = [];

  for (let y = 0; y < SIZE; y++) {
    const row = [];

    for (let x = 0; x < SIZE; x++) {
      row.push({
        type:
          x === 0 || y === 0 || x === SIZE - 1 || y === SIZE - 1
            ? "wall"
            : "floor",
        seen: false
      });
    }

    game.map.push(row);
  }

  game.x = 1;
  game.y = 1;
  game.map[1][1].seen = true;

  // Obstáculos internos
  for (let i = 0; i < 9; i++) {
    const x = 2 + Math.floor(Math.random() * 5);
    const y = 2 + Math.floor(Math.random() * 5);

    if (!(x === 4 && y === 4)) {
      game.map[y][x].type = "wall";
    }
  }

  // Casillas especiales
  const places = [];

  while (places.length < 7) {
    const x = 1 + Math.floor(Math.random() * 7);
    const y = 1 + Math.floor(Math.random() * 7);

    if (
      game.map[y][x].type === "floor" &&
      !(x === 1 && y === 1) &&
      !places.some(p => p.x === x && p.y === y)
    ) {
      places.push({ x, y });
    }
  }

  const specialTypes = [
    "enemy",
    "treasure",
    "potion",
    "key",
    "puzzle",
    "enemy",
    "exit"
  ];

  specialTypes.forEach((type, i) => {
    const p = places[i];
    game.map[p.y][p.x].type = type;
  });

  // Enemigos y recompensas
  game.enemy = null;
  game.puzzle = null;

  renderMap();
  renderMiniMap();
}

function renderMap() {
  mapElement.innerHTML = "";

  const grid = document.createElement("div");
  grid.className = "room-grid";

  grid.style.display = "grid";
  grid.style.gridTemplateColumns = `repeat(${SIZE}, minmax(0, 1fr))`;
  grid.style.gap = "4px";
  grid.style.width = "min(100%, 520px)";
  grid.style.padding = "12px";

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const cell = game.map[y][x];
      const div = document.createElement("div");

      div.style.aspectRatio = "1";
      div.style.display = "grid";
      div.style.placeItems = "center";
      div.style.borderRadius = "5px";
      div.style.fontSize = "clamp(14px, 3vw, 27px)";
      div.style.background = "#292239";
      div.style.border = "1px solid #59446f";

      if (!cell.seen) {
        div.textContent = " ";
        div.style.background = "#080711";
      } else if (x === game.x && y === game.y) {
        div.textContent = tiles.player;
        div.style.background = "#59345f";
        div.style.boxShadow = "0 0 12px #ff70c8";
      } else {
        div.textContent = tiles[cell.type] || "▫️";

        if (cell.type === "wall") {
          div.style.background = "#393044";
        }

        if (cell.type === "enemy") {
          div.style.background = "#54243e";
        }

        if (cell.type === "exit") {
          div.style.background = "#275747";
        }
      }

      grid.appendChild(div);
    }
  }

  mapElement.appendChild(grid);
}

function renderMiniMap() {
  const mini = document.getElementById("miniMap");
  mini.textContent = "";

  game.map.forEach((row, y) => {
    row.forEach((cell, x) => {
      const dot = document.createElement("span");

      dot.textContent =
        x === game.x && y === game.y
          ? "🟣"
          : cell.seen
            ? cell.type === "wall" ? "⬛" : "▫️"
            : "·";

      dot.style.fontSize = "10px";
      mini.appendChild(dot);
    });

    mini.appendChild(document.createElement("br"));
  });
}

function startGame() {
  if (game.started) return;

  game.started = true;

  document.getElementById("startGame").style.display = "none";

  game.roomName = "LAS CATACUMBAS";
  createMap();
  updateStats();

  message("Explora la mazmorra. Cada movimiento puede revelar un peligro.");
  log("Has entrado en las catacumbas.");
}

function move(dx, dy) {
  if (!game.started || game.health <= 0 || game.enemy) return;

  const nx = game.x + dx;
  const ny = game.y + dy;

  if (
    nx < 0 || ny < 0 ||
    nx >= SIZE || ny >= SIZE ||
    game.map[ny][nx].type === "wall"
  ) {
    message("Un muro bloquea tu camino.");
    return;
  }

  game.x = nx;
  game.y = ny;

  const cell = game.map[ny][nx];
  cell.seen = true;

  exploreCell(cell);

  renderMap();
  renderMiniMap();
  updateStats();
}

function exploreCell(cell) {
  switch (cell.type) {
    case "enemy":
      spawnEnemy();
      break;

    case "treasure":
      game.coins += 15 + Math.floor(Math.random() * 16);
      game.xp += 10;
      cell.type = "floor";
      message("¡Encontraste un cofre! Ganaste monedas y experiencia.");
      log("Cofre abierto.");
      checkLevel();
      break;

    case "potion":
      game.potions++;
      cell.type = "floor";
      message("Encontraste una poción.");
      log("Poción guardada.");
      renderInventory();
      break;

    case "key":
      game.keys++;
      cell.type = "floor";
      message("Encontraste una llave misteriosa.");
      log("Llave conseguida.");
      renderInventory();
      break;

    case "puzzle":
      showPuzzle();
      break;

    case "exit":
      nextFloor();
      break;

    default:
      message("La habitación está en silencio...");
  }
}

function spawnEnemy() {
  const enemies = [
    { name: "ESQUELETO", health: 25, attack: 8, reward: 12 },
    { name: "GÓLEM OSCURO", health: 38, attack: 10, reward: 18 },
    { name: "ARAÑA SOMBRÍA", health: 20, attack: 12, reward: 15 }
  ];

  const base = enemies[Math.floor(Math.random() * enemies.length)];

  game.enemy = {
    ...base,
    health: base.health + game.floor * 4,
    maxHealth: base.health + game.floor * 4
  };

  document.getElementById("roomType").textContent = "¡COMBATE!";
  message(`¡Un ${game.enemy.name} apareció! Elige tu acción.`);
  log(`Enemigo encontrado: ${game.enemy.name}.`);
  renderMap();
}

function attackEnemy() {
  if (!game.enemy) {
    message("No hay enemigos cerca.");
    return;
  }

  const damage = game.attack + Math.floor(Math.random() * 6);
  game.enemy.health -= damage;

  message(`¡Golpeaste al ${game.enemy.name}! Daño: ${damage}.`);

  if (game.enemy.health <= 0) {
    defeatEnemy();
  } else {
    enemyTurn();
  }

  renderMap();
  updateStats();
}

function enemyTurn() {
  if (!game.enemy) return;

  const damage = Math.max(
    1,
    game.enemy.attack - game.defense + Math.floor(Math.random() * 4)
  );

  game.health = Math.max(0, game.health - damage);

  message(
    `${game.enemy.name} te atacó. Perdiste ${damage} puntos de vida.`
  );

  log(`Recibiste ${damage} de daño.`);

  if (game.health <= 0) {
    game.started = false;
    message("HAS CAÍDO EN LA MAZMORRA. Reinicia para intentarlo de nuevo.");
    log("Tu aventura ha terminado.");
  }
}

function defeatEnemy() {
  const enemyName = game.enemy.name;

  game.coins += game.enemy.reward;
  game.xp += 20;
  game.defeated++;
  game.enemy = null;

  document.getElementById("roomType").textContent = "EXPLORACIÓN";

  message(`¡Derrotaste a ${enemyName}! Recibiste monedas y experiencia.`);
  log(`${enemyName} derrotado.`);
  checkLevel();
}

function checkLevel() {
  if (game.xp >= game.level * 40) {
    game.xp -= game.level * 40;
    game.level++;
    game.maxHealth += 10;
    game.health = game.maxHealth;
    game.attack += 3;
    game.defense += 1;

    message(`¡SUBISTE AL NIVEL ${game.level}! Tus estadísticas mejoraron.`);
    log(`Nivel ${game.level} alcanzado.`);
  }
}

function showPuzzle() {
  game.puzzle = {
    question: "¿Qué número sigue en la secuencia? 2 - 4 - 8 - 16 - ?",
    answer: "32",
    options: ["24", "30", "32", "36"]
  };

  document.getElementById("puzzleText").textContent =
    game.puzzle.question;

  const options = document.getElementById("puzzleOptions");
  options.innerHTML = "";

  game.puzzle.options.forEach(option => {
    const button = document.createElement("button");
    button.textContent = option;
    button.addEventListener("click", () => solvePuzzle(option));
    options.appendChild(button);
  });

  message("¡Un acertijo bloquea el camino! Resuelve la secuencia.");
}

function solvePuzzle(answer) {
  if (!game.puzzle) return;

  if (answer === game.puzzle.answer) {
    game.coins += 25;
    game.xp += 20;
    game.puzzle = null;

    document.getElementById("puzzleText").textContent =
      "¡Acertijo resuelto!";

    document.getElementById("puzzleOptions").innerHTML = "";

    game.map[game.y][game.x].type = "floor";

    message("¡Correcto! Has ganado 25 monedas y 20 de experiencia.");
    log("Acertijo resuelto.");
    checkLevel();
    updateStats();
    renderMap();
  } else {
    game.energy = Math.max(0, game.energy - 10);
    message("Respuesta incorrecta. Pierdes 10 puntos de energía.");
    log("El acertijo sigue sin resolverse.");
    updateStats();
  }
}

function nextFloor() {
  if (game.keys > 0) {
    game.keys--;
    log("Usaste una llave para abrir la salida.");
  }

  game.floor++;
  game.health = Math.min(game.maxHealth, game.health + 15);
  game.energy = game.maxEnergy;
  game.enemy = null;
  game.puzzle = null;

  game.roomName = `MAZMORRA - PISO ${game.floor}`;

  document.getElementById("roomType").textContent = "EXPLORACIÓN";
  document.getElementById("puzzleText").textContent =
    "Todavía no has encontrado ningún acertijo.";
  document.getElementById("puzzleOptions").innerHTML = "";

  createMap();

  message(`¡Llegaste al piso ${game.floor}! La dificultad aumenta.`);
  log(`Descendiste al piso ${game.floor}.`);
  updateStats();
}

function useItem() {
  if (game.potions <= 0) {
    message("No tienes pociones.");
    return;
  }

  if (game.health === game.maxHealth) {
    message("Tu vida ya está completa.");
    return;
  }

  game.potions--;
  game.health = Math.min(game.maxHealth, game.health + 35);

  message("Usaste una poción. Recuperaste hasta 35 puntos de vida.");
  log("Poción utilizada.");

  renderInventory();
  updateStats();
}

function inspect() {
  if (!game.started) return;

  const cell = game.map[game.y][game.x];

  const descriptions = {
    floor: "Parece una zona segura, pero mantente alerta.",
    wall: "Una pared antigua bloquea el paso.",
    enemy: "Un enemigo peligroso está aquí.",
    treasure: "¡Hay un cofre esperando!",
    potion: "Una poción abandonada.",
    key: "Una llave antigua.",
    puzzle: "Hay símbolos extraños grabados en el suelo.",
    exit: "Una puerta conduce al siguiente piso."
  };

  message(descriptions[cell.type] || "No descubres nada especial.");
}

function renderInventory() {
  const inventory = document.getElementById("inventory");
  inventory.innerHTML = "";

  const items = [
    { icon: "🗝️", count: game.keys },
    { icon: "🧪", count: game.potions },
    { icon: "⚔️", count: 1 },
    { icon: "🛡️", count: 1 },
    { icon: "🪙", count: game.coins },
    { icon: "🎒", count: 1 }
  ];

  items.forEach(item => {
    const slot = document.createElement("div");
    slot.className = "inventory-slot";
    slot.textContent = item.icon;
    slot.title = `Cantidad: ${item.count}`;
    inventory.appendChild(slot);
  });
}

document.getElementById("startGame").addEventListener("click", startGame);

document.getElementById("moveUp").addEventListener("click", () => move(0, -1));
document.getElementById("moveDown").addEventListener("click", () => move(0, 1));
document.getElementById("moveLeft").addEventListener("click", () => move(-1, 0));
document.getElementById("moveRight").addEventListener("click", () => move(1, 0));

document.getElementById("attackButton").addEventListener("click", attackEnemy);
document.getElementById("useItemButton").addEventListener("click", useItem);
document.getElementById("inspectButton").addEventListener("click", inspect);

document.addEventListener("keydown", event => {
  const keys = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    w: [0, -1],
    s: [0, 1],
    a: [-1, 0],
    d: [1, 0]
  };

  if (keys[event.key]) {
    event.preventDefault();
    move(...keys[event.key]);
  }

  if (event.key === " ") {
    event.preventDefault();
    attackEnemy();
  }
});

updateStats();
renderInventory();
