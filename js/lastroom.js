const mapElement = document.getElementById("dungeonMap");
const messageElement = document.getElementById("gameMessage");
const logElement = document.getElementById("gameLog");
const inventoryElement = document.getElementById("inventory");

const SIZE = 45;
const VIEW_WIDTH = 15;
const VIEW_HEIGHT = 11;
let mapZoom = 1;
let showFullMap = false;
let mapExpanded = false;

const icons = {
  wall: "🧱",
  floor: "▫️",
  enemy: "👹",
  treasure: "📦",
  potion: "🧪",
  key: "🗝️",
  exit: "🚪",
  puzzle: "🔮",
  clue: "📜",
  trap: "⚠️",
  lever: "⚙️"
};

let game = {};
const characters = [
  {
    id: "explorer",
    name: "EXPLORADORA",
    icon: "🧝",
    price: 0,
    skill: "Revela las habitaciones cercanas",
    description: "Ideal para descubrir caminos secretos."
  },
  {
    id: "hacker",
    name: "HACKER",
    icon: "💻",
    price: 45,
    skill: "Escanea todo el mapa",
    description: "Descubre zonas y mecanismos ocultos."
  },
  {
    id: "mage",
    name: "MAGA RÚNICA",
    icon: "🔮",
    price: 65,
    skill: "Recupera 30 puntos de vida",
    description: "Una curación para momentos difíciles."
  },
  {
    id: "guardian",
    name: "GUARDIANA",
    icon: "🛡️",
    price: 75,
    skill: "Bloquea el próximo golpe",
    description: "Protección extra durante el combate."
  },
  {
    id: "shadow",
    name: "SOMBRA",
    icon: "🌑",
    price: 90,
    skill: "Potencia tu próximo ataque",
    description: "Un golpe especial más poderoso."
  }
];

let currentCharacter = localStorage.getItem("lastroom_character") || "explorer";
let unlockedCharacters = JSON.parse(
  localStorage.getItem("lastroom_unlocked") || '["explorer"]'
);

function resetGame() {
  game = {
    started: false,
    floor: 1,
    x: 1,
    y: 1,
    health: 100,
    maxHealth: 100,
    energy: 50,
    maxEnergy: 50,
    attack: 10,
      bonusAttack: 0,
    shieldNextHit: false,
    defense: 5,
    level: 1,
    xp: 0,
    coins: Number(localStorage.getItem("lastroom_coins") || 0),
    keys: 0,
    potions: 2,
    clues: [],
    enemy: null,
    puzzle: null,
    map: [],
    roomName: "HABITACIÓN INICIAL",
    defeated: 0,
    solved: 0
  };

  updateStats();
  renderInventory();
}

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
    `${game.health / game.maxHealth * 100}%`;

  document.getElementById("energyBar").style.width =
    `${game.energy / game.maxEnergy * 100}%`;

  document.getElementById("attack").textContent = game.attack;
  document.getElementById("defense").textContent = game.defense;
  document.getElementById("level").textContent = game.level;
  document.getElementById("coins").textContent = game.coins;
  localStorage.setItem("lastroom_coins", game.coins);
  document.getElementById("roomName").textContent = game.roomName;
}function renderCharacterShop() {
  const container = document.getElementById("characterCards");
  const shopCoins = document.getElementById("shopCoins");

  if (!container || !shopCoins) return;

  shopCoins.textContent = game.coins;
  container.innerHTML = "";

  characters.forEach(character => {
    const unlocked = unlockedCharacters.includes(character.id);
    const selected = currentCharacter === character.id;

    const card = document.createElement("div");
    card.className = "character-card";

    card.innerHTML = `
      <h3>${character.icon} ${character.name}</h3>
      <p>${character.description}</p>
      <p>✨ ${character.skill}</p>
      <p>🪙 ${character.price}</p>
      <button>
        ${selected ? "SELECCIONADO" : unlocked ? "ELEGIR" : "COMPRAR"}
      </button>
    `;

    const button = card.querySelector("button");

    button.disabled = selected;

    button.addEventListener("click", () => {
      if (unlocked) {
        currentCharacter = character.id;
        localStorage.setItem("lastroom_character", currentCharacter);
      } else {
        if (game.coins < character.price) {
          alert("¡No tienes suficientes monedas!");
          return;
        }

        game.coins -= character.price;
        localStorage.setItem("lastroom_coins", game.coins);
        unlockedCharacters.push(character.id);

        localStorage.setItem(
          "lastroom_unlocked",
          JSON.stringify(unlockedCharacters)
        );

        currentCharacter = character.id;
        localStorage.setItem("lastroom_character", currentCharacter);
      }

      updateStats();
      renderCharacterShop();
    });

    container.appendChild(card);
  });
}

document.getElementById("openCharacterShop")?.addEventListener("click", () => {
  document.getElementById("characterShop").classList.add("open");
  renderCharacterShop();
});

document.getElementById("closeCharacterShop")?.addEventListener("click", () => {
  document.getElementById("characterShop").classList.remove("open");
});

function addSpecial(type, amount = 1) {
  let placed = 0;
  let attempts = 0;

  while (placed < amount && attempts < 500) {
    attempts++;

    const x = 1 + Math.floor(Math.random() * (SIZE - 2));
    const y = 1 + Math.floor(Math.random() * (SIZE - 2));

    if (
      game.map[y][x].type === "floor" &&
      !(x === 1 && y === 1)
    ) {
      game.map[y][x].type = type;
      placed++;
    }
  }
}

function useCharacterSkill() {
  if (game.energy < 20) {
    log("No tienes suficiente energía para usar tu habilidad.");
    return;
  }

  game.energy -= 20;

  switch (currentCharacter) {
    case "explorer":
      revealNearby();
      log("🧭 ¡La exploradora revela los alrededores!");
      break;

    case "hacker":
      revealWholeFloor();
      log("💻 ¡Escaneo completo del mapa!");
      break;

    case "mage":
      game.health = Math.min(game.maxHealth, game.health + 30);
      log("🔮 ¡La maga recuperó 30 puntos de vida!");
      break;

    case "guardian":
      game.shieldNextHit = true;
      log("🛡️ ¡La guardiana activó su escudo!");
      break;

    case "shadow":
      game.bonusAttack = 15;
      log("🌑 ¡Tu próximo ataque tendrá +15 de daño!");
      break;
  }

  updateStats();
}


function revealNearby() {
  const radius = 2;

  for (let y = game.y - radius; y <= game.y + radius; y++) {
    for (let x = game.x - radius; x <= game.x + radius; x++) {
      if (
        y >= 0 && y < SIZE &&
        x >= 0 && x < SIZE
      ) {
        game.map[y][x].seen = true;
      }
    }
  }
}

function revealWholeFloor() {
  game.map.forEach(row => {
    row.forEach(cell => {
      cell.seen = true;
    });
  });

  renderMap();
  renderMiniMap();
}

function createMap() {
  game.map = [];

  // Crear el mundo lleno de paredes
  for (let y = 0; y < SIZE; y++) {
    const row = [];

    for (let x = 0; x < SIZE; x++) {
      row.push({ type: "wall", seen: false });
    }

    game.map.push(row);
  }

  const rooms = [];

  function carveRoom(room) {
    for (let y = room.y; y < room.y + room.h; y++) {
      for (let x = room.x; x < room.x + room.w; x++) {
        game.map[y][x].type = "floor";
      }
    }
  }

  function carveHorizontal(x1, x2, y) {
    for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) {
      game.map[y][x].type = "floor";
    }
  }

  function carveVertical(y1, y2, x) {
    for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) {
      game.map[y][x].type = "floor";
    }
  }

  // Generar 14 habitaciones conectadas
  for (let i = 0; i < 14; i++) {
    const room = {
      x: 2 + Math.floor(Math.random() * 30),
      y: 2 + Math.floor(Math.random() * 30),
      w: 5 + Math.floor(Math.random() * 5),
      h: 5 + Math.floor(Math.random() * 4)
    };

    rooms.push(room);
    carveRoom(room);

    if (i > 0) {
      const previous = rooms[i - 1];

      const x1 = previous.x + Math.floor(previous.w / 2);
      const y1 = previous.y + Math.floor(previous.h / 2);
      const x2 = room.x + Math.floor(room.w / 2);
      const y2 = room.y + Math.floor(room.h / 2);

      carveHorizontal(x1, x2, y1);
      carveVertical(y1, y2, x2);
    }
  }

  // Posición inicial
  game.x = rooms[0].x + Math.floor(rooms[0].w / 2);
  game.y = rooms[0].y + Math.floor(rooms[0].h / 2);
  revealNearby();

  // Elementos de exploración
  addSpecial("enemy", 8);
  addSpecial("treasure", 5);
  addSpecial("potion", 4);
  addSpecial("key", 2);
  addSpecial("puzzle", 5);
  addSpecial("clue", 4);
  addSpecial("exit");

  game.enemy = null;
  game.puzzle = null;

  renderMap();
  renderMiniMap();
  renderInventory();
}


function renderMap() {
  mapElement.innerHTML = "";

  const grid = document.createElement("div");
  grid.className = "room-grid";

  const columns = showFullMap ? SIZE : VIEW_WIDTH;
  const rows = showFullMap ? SIZE : VIEW_HEIGHT;

  const cellSize = showFullMap
    ? 18 * mapZoom
    : 42 * mapZoom;

  const gap = showFullMap ? 2 : 4;

  grid.style.display = "grid";
  grid.style.gridTemplateColumns = `repeat(${columns}, ${cellSize}px)`;
  grid.style.gridTemplateRows = `repeat(${rows}, ${cellSize}px)`;
  grid.style.gap = `${gap}px`;
  grid.style.width = "max-content";
  grid.style.padding = "12px";
  grid.style.boxSizing = "border-box";

  mapElement.style.overflow = "auto";

  const startX = showFullMap
    ? 0
    : game.x - Math.floor(VIEW_WIDTH / 2);

  const startY = showFullMap
    ? 0
    : game.y - Math.floor(VIEW_HEIGHT / 2);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const worldX = startX + x;
      const worldY = startY + y;

      const div = document.createElement("div");

      div.style.width = `${cellSize}px`;
      div.style.height = `${cellSize}px`;
      div.style.boxSizing = "border-box";

      if (
        worldX < 0 || worldY < 0 ||
        worldX >= SIZE || worldY >= SIZE
      ) {
        div.className = "room-cell wall";
        grid.appendChild(div);
        continue;
      }

      const cell = game.map[worldY][worldX];
      const isPlayer = worldX === game.x && worldY === game.y;

      div.className = `room-cell ${cell.type}`;

      if (!cell.seen) {
        div.classList.add("unexplored");
      } else {
        const span = document.createElement("span");
        span.className = "cell-object";
        span.textContent = isPlayer ? "🧝" : (icons[cell.type] || "");
        div.appendChild(span);

        if (isPlayer) {
          div.classList.add("player-cell");
        }
      }

      div.title = cell.seen ? cell.type : "Zona desconocida";
      grid.appendChild(div);
    }
  }

  mapElement.appendChild(grid);
}

function startGame() {
  if (game.started) return;

  game.started = true;

  const startButton = document.getElementById("startGame");
  if (startButton) startButton.style.display = "none";

  game.roomName = "LAS CATACUMBAS";
  createMap();
  updateStats();

  message("Explora las catacumbas. Observa cada objeto: algunos esconden pistas.");
  log("Has entrado en las catacumbas.");
}

function setupMapControls() {
  const fullMapBtn = document.getElementById("fullMapBtn");
  const zoomInBtn = document.getElementById("zoomInBtn");
  const zoomOutBtn = document.getElementById("zoomOutBtn");
  const expandMapBtn = document.getElementById("expandMapBtn");
  const zoomLevel = document.getElementById("zoomLevel");

  if (!fullMapBtn || !zoomInBtn || !zoomOutBtn || !expandMapBtn) return;

  fullMapBtn.addEventListener("click", () => {
    showFullMap = !showFullMap;

    fullMapBtn.textContent = showFullMap
      ? "🧭 VOLVER A EXPLORAR"
      : "🗺️ MAPA COMPLETO";

    renderMap();
  });

  zoomInBtn.addEventListener("click", () => {
    mapZoom = Math.min(2, mapZoom + 0.2);
    zoomLevel.textContent = `${Math.round(mapZoom * 100)}%`;
    renderMap();
  });

  zoomOutBtn.addEventListener("click", () => {
    mapZoom = Math.max(0.4, mapZoom - 0.2);
    zoomLevel.textContent = `${Math.round(mapZoom * 100)}%`;
    renderMap();
  });

  expandMapBtn.addEventListener("click", () => {
    mapExpanded = !mapExpanded;

    mapElement.classList.toggle("map-expanded", mapExpanded);

    expandMapBtn.textContent = mapExpanded
      ? "⛶ RESTAURAR"
      : "⛶ EXPANDIR";
  });
}

function move(dx, dy) {
  if (!game.started || game.health <= 0 || game.enemy || game.puzzle) {
    return;
  }

  const nx = game.x + dx;
  const ny = game.y + dy;

  if (
    nx < 0 || ny < 0 ||
    nx >= SIZE || ny >= SIZE ||
    game.map[ny][nx].type === "wall"
  ) {
    message("Una pared de piedra bloquea tu camino.");
    return;
  }

  game.x = nx;
game.y = ny;

revealNearby();

const cell = game.map[ny][nx];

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
      game.coins += 20 + Math.floor(Math.random() * 21);
      game.xp += 10;
      cell.type = "floor";
      message("¡Cofre descubierto! Has conseguido monedas y experiencia.");
      log("Abriste un cofre antiguo.");
      checkLevel();
      break;

    case "potion":
      game.potions++;
      cell.type = "floor";
      message("¡Encontraste una poción!");
      log("Poción guardada en el inventario.");
      renderInventory();
      break;

    case "key":
      game.keys++;
      cell.type = "floor";
      message("¡Encontraste una llave antigua!");
      log("Llave guardada.");
      renderInventory();
      break;

    case "puzzle":
      showPuzzle();
      break;

    case "clue":
      findClue(cell);
      break;

    case "exit":
      nextFloor();
      break;

    default:
      message("El lugar está en silencio. Observa bien a tu alrededor.");
  }
}

function findClue(cell) {
  const clues = [
    "Las antorchas señalan el camino correcto: izquierda, derecha, izquierda.",
    "En una inscripción se lee: el doble de 12 más 4.",
    "Un libro dice: el orden importa tanto como los símbolos.",
    "La pared tiene una frase: primero el menor, después el mayor."
  ];

  const clue = clues[Math.floor(Math.random() * clues.length)];

  game.clues.push(clue);
  cell.type = "floor";

  message("¡Encontraste una nota! Revisa tus pistas en el inventario.");
  log("Nueva pista descubierta.");
  renderInventory();
}

function spawnEnemy() {
  const enemies = [
    { name: "ESQUELETO", health: 25, attack: 8, reward: 12 },
    { name: "GÓLEM OSCURO", health: 38, attack: 10, reward: 18 },
    { name: "ARAÑA SOMBRÍA", health: 20, attack: 12, reward: 15 }
  ];

  const base = enemies[Math.floor(Math.random() * enemies.length)];
  const hp = base.health + game.floor * 4;

  game.enemy = {
    ...base,
    health: hp,
    maxHealth: hp
  };

  document.getElementById("roomType").textContent = "¡COMBATE!";
  message(`¡${game.enemy.name} apareció! Pulsa ESPACIO o J para atacar.`);
  log(`Enemigo encontrado: ${game.enemy.name}.`);
  renderMap();
}

function attackEnemy() {
  if (!game.started) return;

  if (!game.enemy) {
    message("No hay enemigos a los que atacar.");
    return;
  }

  const damage = game.attack + (game.bonusAttack || 0) +
  Math.floor(Math.random() * 6);

game.bonusAttack = 0;
  game.enemy.health -= damage;

  message(`¡Impacto! Has causado ${damage} puntos de daño.`);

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

  if (game.shieldNextHit) {
  game.shieldNextHit = false;
  message("🛡️ ¡La Guardiana bloqueó el ataque!");
  log("El escudo absorbió todo el daño.");
  updateStats();
  return;
}

game.health = Math.max(0, game.health - damage);

  message(`${game.enemy.name} respondió. Perdiste ${damage} puntos de vida.`);
  log(`Recibiste ${damage} de daño.`);

  if (game.health <= 0) {
    game.started = false;
    message("HAS CAÍDO EN LA MAZMORRA. Pulsa R para comenzar otra aventura.");
    log("Tu aventura ha terminado.");
  }
}

function defeatEnemy() {
  const name = game.enemy.name;

  game.coins += game.enemy.reward;
  game.xp += 20;
  game.defeated++;
  game.enemy = null;

  document.getElementById("roomType").textContent = "EXPLORACIÓN";

  message(`¡${name} derrotado! Has conseguido monedas y experiencia.`);
  log(`${name} fue derrotado.`);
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

    message(`¡NIVEL ${game.level}! Tus estadísticas han mejorado.`);
    log(`Subiste al nivel ${game.level}.`);
  }
}


const puzzles = [];

const puzzleGenerators = [
  function () {
    const n = Math.floor(Math.random() * 15) + 2;
    const answer = n * n;

    return {
      name: "EL CÓDIGO DE LAS SOMBRAS",
      category: "PATRONES",
      question: `Completa la secuencia: ${n*n}, ${(n+1)**2}, ${(n+2)**2}, ¿qué número sigue?`,
      answer: String((n+3)**2),
      hint: "Son números cuadrados perfectos."
    };
  },

  function () {
    const a = Math.floor(Math.random() * 20) + 5;
    const b = Math.floor(Math.random() * 15) + 3;
    const answer = a * 2 + b;

    return {
      name: "LA PUERTA MATEMÁTICA",
      category: "MATEMÁTICA",
      question: `Una puerta muestra ${a} y ${b}. Debes calcular: (${a} × 2) + ${b}. ¿Cuál es el resultado?`,
      answer: String(answer),
      hint: "Multiplica primero y suma después."
    };
  },

  function () {
    const n = Math.floor(Math.random() * 20) + 5;
    const answer = n + 7;

    return {
      name: "EL MENSAJE CIFRADO",
      category: "CÓDIGOS",
      question: `El cristal tiene el número ${n}. El pergamino indica que debes sumarle 7. ¿Qué número abre la puerta?`,
      answer: String(answer),
      hint: "Suma siete al número del cristal."
    };
  },

  function () {
    const n = Math.floor(Math.random() * 12) + 3;
    const answer = n * 3;

    return {
      name: "LA BALANZA ANTIGUA",
      category: "LÓGICA",
      question: `Cada cristal pesa ${n} unidades. Si tienes 3 cristales iguales, ¿cuánto pesan juntos?`,
      answer: String(answer),
      hint: "Multiplica el peso de un cristal por tres."
    };
  },

  function () {
    const n = Math.floor(Math.random() * 15) + 2;
    const answer = n * 2 + 1;

    return {
      name: "EL SUELO DE LOS NÚMEROS",
      category: "SECUENCIAS",
      question: `Continúa la secuencia: ${n}, ${n+2}, ${n+4}, ${n+6}, ¿qué sigue?`,
      answer: String(n + 8),
      hint: "Todos los números aumentan en la misma cantidad."
    };
  },

  function () {
    const words = [
      ["ROMA", "AMOR"],
      ["ATAR", "RATA"],
      ["SACO", "OCAS"],
      ["RAMO", "OMAR"]
    ];

    const chosen = words[Math.floor(Math.random() * words.length)];

    return {
      name: "EL ESPEJO MISTERIOSO",
      category: "OBSERVACIÓN",
      question: `El espejo invierte las letras de la palabra ${chosen[0]}. ¿Qué palabra aparece?`,
      answer: chosen[1],
      hint: "Lee la palabra desde la última letra hasta la primera."
    };
  }
  
  ,
  function () {
    const a = Math.floor(Math.random() * 8) + 2;
    const b = Math.floor(Math.random() * 8) + 2;

    return {
      name: "LA PUERTA DE LAS ECUACIONES",
      category: "LÓGICA",
      question: `Si ${a}x + ${b} = ${a * 5 + b}, ¿cuánto vale x?`,
      answer: "5",
      hint: "Resta primero el número que se suma y después divide."
    };
  },

  function () {
    const n = Math.floor(Math.random() * 10) + 2;

    return {
      name: "EL LABERINTO DE LOS PATRONES",
      category: "SECUENCIAS",
      question: `Completa: ${n}, ${n * 2}, ${n * 4}, ${n * 8}, ¿qué sigue?`,
      answer: String(n * 16),
      hint: "Cada número es el doble del anterior."
    };
  },

  function () {
    const a = Math.floor(Math.random() * 20) + 10;
    const b = Math.floor(Math.random() * 10) + 2;

    return {
      name: "EL COFRE DEL MERCADER",
      category: "DEDUCCIÓN",
      question: `Tienes ${a} monedas. Gastas ${b} y después encuentras el doble de lo que gastaste. ¿Cuántas tienes ahora?`,
      answer: String(a - b + b * 2),
      hint: "Primero resta lo gastado y luego suma el doble de esa cantidad."
    };
  },

  function () {
    const n = Math.floor(Math.random() * 20) + 10;

    return {
      name: "EL CÓDIGO DEL TEMPLO",
      category: "CÓDIGOS",
      question: `El número secreto es ${n}. El templo lo multiplica por 3 y después resta ${n}. ¿Cuál es el resultado?`,
      answer: String(n * 2),
      hint: "Multiplica por tres y resta el número original."
    };
  }
  
  ,
  function () {
    const symbols = ["◆", "●", "▲", "★", "■"];
    const values = {};

    symbols.forEach(symbol => {
      values[symbol] = Math.floor(Math.random() * 8) + 2;
    });

    const selected = symbols.slice(0, 3);
    const a = selected[0];
    const b = selected[1];
    const c = selected[2];

    const answer = values[a] + values[b] * values[c];

    return {
      name: "EL TEMPLO DE LOS SÍMBOLOS",
      category: "CÓDIGOS",
      question:
        `${a} = ${values[a]}, ${b} = ${values[b]}, ${c} = ${values[c]}. ¿Cuánto vale ${a} + ${b} × ${c}?`,
      answer: String(answer),
      hint: "Recuerda respetar el orden de las operaciones: primero multiplicar."
    };
  }

  ,
  function () {
    const a = Math.floor(Math.random() * 6) + 2;
    const b = Math.floor(Math.random() * 6) + 2;
    const c = a + b;

    const answer = `${a}${b}${c}`;

    return {
      name: "LA CONTRASEÑA DEL ARCHIVISTA",
      category: "ESCAPE ROOM",
      question:
        `Hay tres símbolos en una puerta. Primera cifra: ${a}. Segunda cifra: ${b}. La tercera cifra es la suma de las dos anteriores. ¿Cuál es la contraseña de tres cifras?`,
      answer,
      hint: `La última cifra debe ser ${a} + ${b}. Escribe las tres cifras en orden.`
    };
  }

  ,
  function () {
    const first = Math.floor(Math.random() * 8) + 2;
    const second = Math.floor(Math.random() * 8) + 2;
    const third = first + second;

    const stages = [
      {
        question: `PRIMER SELLO: La inscripción muestra ${first} cristales y ${second} más. ¿Cuántos hay en total?`,
        answer: String(third),
        options: [
          String(third),
          String(third + 2),
          String(third - 1),
          String(third + 4)
        ].sort(() => Math.random() - 0.5)
      },
      {
        question: `SEGUNDO SELLO: Multiplica el resultado anterior (${third}) por 2. ¿Cuál es el código final?`,
        answer: String(third * 2),
        options: [
          String(third * 2),
          String(third + 2),
          String(third * 3),
          String(third * 2 + 5)
        ].sort(() => Math.random() - 0.5)
      }
    ];

    return {
      name: "EL LABORATORIO DE LOS TRES SELLOS",
      category: "ESCAPE ROOM",
      question: stages[0].question,
      options: stages[0].options,
      answer: stages[stages.length - 1].answer,
      stages,
      stageIndex: 0,
      hint: "Resuelve cada etapa en orden. La respuesta anterior te ayudará."
    };
  }

];


function generatePuzzle() {
  const generator =
    puzzleGenerators[
      Math.floor(Math.random() * puzzleGenerators.length)
    ];

  const puzzle = generator();
  if (puzzle.stages) {
  puzzle.options = puzzle.stages[0].options;
  puzzle.question = puzzle.stages[0].question;
  return puzzle;
}
  const floorDifficulty = Math.min(game.floor || 1, 10);

puzzle.difficulty = floorDifficulty;

puzzle.category = puzzle.category || "MISTERIO";
  const correct = String(puzzle.answer);
  const wrongAnswers = new Set();

  if (!Number.isNaN(Number(correct)) && correct.trim() !== "") {
    while (wrongAnswers.size < 3) {
      const variation = Math.floor(Math.random() * 9) + 1;
      const wrong = Math.random() < 0.5
        ? Number(correct) + variation
        : Math.max(0, Number(correct) - variation);

      if (String(wrong) !== correct) {
        wrongAnswers.add(String(wrong));
      }
    }
  } else {
    const alternatives = [
      "ROMA", "MORA", "ARMO", "RATO",
      "CASA", "SALA", "RAMA", "LAGO"
    ].filter(word => word !== correct);

    while (wrongAnswers.size < 3) {
      const index = Math.floor(Math.random() * alternatives.length);
      wrongAnswers.add(alternatives[index]);
    }
  }

  puzzle.options = [
    correct,
    ...wrongAnswers
  ].sort(() => Math.random() - 0.5);

  return puzzle;
}

function showPuzzle() {
  const puzzle = generatePuzzle();

  game.puzzle = puzzle;

  document.getElementById("puzzleText").textContent =
  `PISO ${game.floor || 1} · ${puzzle.category} · DIFICULTAD ${puzzle.difficulty}/10\n${puzzle.name}: ${puzzle.question}`;

  const options = document.getElementById("puzzleOptions");
  options.innerHTML = "";

  puzzle.options.forEach(option => {
    const button = document.createElement("button");
    button.textContent = option;
    button.addEventListener("click", () => solvePuzzle(option));
    options.appendChild(button);
  });

  const hintButton = document.createElement("button");
  hintButton.textContent = "VER PISTA";
  hintButton.className = "hint-button";
  hintButton.addEventListener("click", () => {
    message("PISTA: " + puzzle.hint);
  });
  options.appendChild(hintButton);

  document.getElementById("roomType").textContent = "ACERTIJO";
  message("¡Una prueba bloquea el camino! Piensa antes de responder.");
}

function solvePuzzle(answer) {
  if (!game.puzzle) return;
if (game.puzzle.stages && game.puzzle.stageIndex !== undefined) {
  const stage = game.puzzle.stages[game.puzzle.stageIndex];

  if (answer !== stage.answer) {
    game.energy = Math.max(0, game.energy - 10);
    message("Respuesta incorrecta. Inténtalo de nuevo.");
    updateStats();
    return;
  }

  game.puzzle.stageIndex++;

  if (game.puzzle.stageIndex < game.puzzle.stages.length) {
    const nextStage = game.puzzle.stages[game.puzzle.stageIndex];

    document.getElementById("puzzleText").textContent =
      `${game.puzzle.name} · ETAPA ${game.puzzle.stageIndex + 1}: ${nextStage.question}`;

    const options = document.getElementById("puzzleOptions");
    options.innerHTML = "";

    nextStage.options.forEach(option => {
      const button = document.createElement("button");
      button.textContent = option;
      button.addEventListener("click", () => solvePuzzle(option));
      options.appendChild(button);
    });

    message("¡Correcto! Has desbloqueado la siguiente etapa.");
    return;
  }

  answer = game.puzzle.answer;
}
  if (answer === game.puzzle.answer) {
    game.coins += 25;
    game.xp += 20;
    game.solved++;
    game.puzzle = null;

    game.map[game.y][game.x].type = "floor";

    document.getElementById("puzzleText").textContent =
      "¡Prueba superada! Has abierto el mecanismo.";

    document.getElementById("puzzleOptions").innerHTML = "";
    document.getElementById("roomType").textContent = "EXPLORACIÓN";

    message("¡Correcto! Ganaste 25 monedas y 20 de experiencia.");
    log("Acertijo resuelto.");
    checkLevel();
    renderMap();
    updateStats();
  } else {
    game.energy = Math.max(0, game.energy - 10);
    message("No es correcto. Observa las pistas e inténtalo otra vez.");
    log("Respuesta incorrecta. Perdiste 10 puntos de energía.");
    updateStats();
  }
}

function nextFloor() {
  if (game.keys <= 0) {
    message("La puerta está cerrada. Necesitas encontrar una llave.");
    return;
  }

  game.keys--;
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

  message(`¡Piso ${game.floor}! La mazmorra es cada vez más peligrosa.`);
  log(`Descendiste al piso ${game.floor}.`);
  updateStats();
}

function usePotion() {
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

  message("Poción utilizada. Recuperaste hasta 35 puntos de vida.");
  log("Usaste una poción.");
  renderInventory();
  updateStats();
}

function showClues() {
  if (game.clues.length === 0) {
    message("Todavía no has encontrado pistas.");
    return;
  }

  message("PISTA: " + game.clues[game.clues.length - 1]);
}

function renderInventory() {
  inventoryElement.innerHTML = "";

  const items = [
    { icon: "🧪", name: "Poción", count: game.potions, action: usePotion },
    { icon: "🗝️", name: "Llave", count: game.keys, action: () => message("Las llaves sirven para abrir las puertas de salida.") },
    { icon: "📜", name: "Pistas", count: game.clues.length, action: showClues },
    { icon: "🪙", name: "Monedas", count: game.coins, action: () => message(`Tienes ${game.coins} monedas.`) },
    { icon: "⚔️", name: "Ataque", count: game.attack, action: () => message(`Tu ataque actual es ${game.attack}.`) },
    { icon: "🛡️", name: "Defensa", count: game.defense, action: () => message(`Tu defensa actual es ${game.defense}.`) }
  ];

  items.forEach(item => {
    const button = document.createElement("button");
    button.className = "inventory-slot";
    button.type = "button";
    button.innerHTML = `
      <span class="inventory-icon">${item.icon}</span>
      <span class="inventory-count">${item.count}</span>
      <small>${item.name}</small>
    `;
    button.title = `${item.name}: ${item.count}`;
    button.addEventListener("click", item.action);
    inventoryElement.appendChild(button);
  });
}

function inspect() {
  if (!game.started) return;

  const cell = game.map[game.y][game.x];

  const descriptions = {
    floor: "El suelo está cubierto de polvo y marcas antiguas.",
    enemy: "Un enemigo peligroso está aquí.",
    treasure: "Un cofre antiguo. ¡Podría contener monedas!",
    potion: "Una poción abandonada.",
    key: "Una llave antigua. Podría abrir una puerta.",
    puzzle: "Un mecanismo con símbolos extraños.",
    clue: "Hay una nota escondida entre las piedras.",
    exit: "Una puerta antigua. Parece necesitar una llave."
  };

  message(descriptions[cell.type] || "No descubres nada especial.");
}

function interact() {
  if (!game.started) return;

  if (game.puzzle) {
    message("Resuelve el acertijo antes de continuar.");
    return;
  }

  if (game.enemy) {
    message("¡Estás en combate! Pulsa ESPACIO o J para atacar.");
    return;
  }

  const cell = game.map[game.y][game.x];

  if (cell.type === "exit") {
    nextFloor();
  } else if (cell.type === "clue") {
    findClue(cell);
    renderMap();
  } else {
    inspect();
  }
}

function restartGame() {
  resetGame();
  logElement.innerHTML = "<p>Una nueva aventura comienza...</p>";
  document.getElementById("puzzleText").textContent =
    "Todavía no has encontrado ningún acertijo.";
  document.getElementById("puzzleOptions").innerHTML = "";

  mapElement.innerHTML = `
    <div class="map-placeholder">
      <div class="map-symbol">🏰</div>
      <h2>THE LAST ROOM</h2>
      <p>Los secretos aguardan bajo la oscuridad...</p>
      <button id="startGame">ENTRAR A LA MAZMORRA</button>
    </div>
  `;

  document.getElementById("startGame").addEventListener("click", startGame);
  message("Encuentra la salida. Pero no confíes en todo lo que ves.");
  document.getElementById("roomType").textContent = "EXPLORACIÓN";
}

document.getElementById("startGame").addEventListener("click", startGame);

document.getElementById("attackButton").addEventListener("click", attackEnemy);
document.getElementById("useItemButton").addEventListener("click", usePotion);
document.getElementById("inspectButton").addEventListener("click", inspect);

document.addEventListener("keydown", event => {
  if (
    event.target.tagName === "INPUT" ||
    event.target.tagName === "TEXTAREA"
  ) return;

  const key = event.key.toLowerCase();

  const directions = {
    arrowup: [0, -1],
    w: [0, -1],
    arrowdown: [0, 1],
    s: [0, 1],
    arrowleft: [-1, 0],
    a: [-1, 0],
    arrowright: [1, 0],
    d: [1, 0]
  };

  if (directions[key]) {
    event.preventDefault();
    move(...directions[key]);
  }

  if (key === " " || key === "j") {
    event.preventDefault();
    attackEnemy();
  }

  if (key === "e") interact();

  if (key === "1") usePotion();
  if (key === "q") {
  event.preventDefault();
  useCharacterSkill();
}

  if (key === "i") {
    document.querySelector(".inventory-panel")
      ?.classList.toggle("inventory-open");
    message("Inventario: selecciona un objeto para utilizarlo.");
  }

  if (key === "r" && !game.started) {
    restartGame();
  }
});

resetGame();
setupMapControls();
