
/* =========================================
   MATÍAS BOXING
   SISTEMA PRINCIPAL DEL JUEGO
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  // ELEMENTOS PRINCIPALES
  const modeButtons = document.querySelectorAll(".mode-card");

  // INFORMACIÓN DE LOS MODOS
  const modes = {
    campaign: {
      name: "STORY MODE",
      description: "20 combates te esperan. Prepárate para convertirte en campeón.",
      message: "¡Tu historia comienza en la arena!"
    },

    survival: {
      name: "SURVIVAL MODE",
      description: "Enfréntate a rivales cada vez más difíciles.",
      message: "¡Demuestra cuánto puedes resistir!"
    },

    free: {
      name: "FREE FIGHT",
      description: "Entrena y combate sin avanzar en la campaña.",
      message: "¡La arena está lista!"
    }
  };

  // PERFIL DEL JUGADOR
  const defaultProfile = {
    player: "Mafer",
    level: 1,
    experience: 0,
    coins: 0,
    gamesPlayed: 0,
    achievements: []
  };

  function getProfile() {
    try {
      const saved = JSON.parse(
        localStorage.getItem("mm_arcade_profile")
      );

      if (saved && typeof saved === "object") {
        return { ...defaultProfile, ...saved };
      }
    } catch (error) {
      console.warn("No se pudo cargar el perfil:", error);
    }

    return { ...defaultProfile };
  }

  // GUARDAR EL MODO SELECCIONADO
  function selectMode(mode) {
    const selectedMode = modes[mode];

    if (!selectedMode) return;

    const profile = getProfile();

    const gameData = {
      mode: mode,
      modeName: selectedMode.name,
      player: profile.player,
      selectedAt: Date.now()
    };

    localStorage.setItem(
      "mm_boxing_session",
      JSON.stringify(gameData)
    );

    // PREPARAR EL MENSAJE DEL MODO
    showModeMessage(selectedMode);
  }

  // MENSAJE DE CONFIRMACIÓN
  function showModeMessage(mode) {

    const oldMessage = document.querySelector(
      ".boxing-mode-message"
    );

    if (oldMessage) {
      oldMessage.remove();
    }

    const message = document.createElement("div");

    message.className = "boxing-mode-message";

    message.innerHTML = `
      <div class="boxing-message-content">
        <span class="boxing-message-icon">🥊</span>
        <h3>${mode.name}</h3>
        <p>${mode.description}</p>
        <strong>${mode.message}</strong>
        <button class="boxing-message-close">
          ¡ENTENDIDO!
        </button>
      </div>
    `;

    document.body.appendChild(message);

    const closeButton = message.querySelector(
      ".boxing-message-close"
    );

    closeButton.addEventListener("click", () => {
      message.remove();
    });

    message.addEventListener("click", (event) => {
      if (event.target === message) {
        message.remove();
      }
    });
  }

  // ACTIVAR LOS BOTONES
  modeButtons.forEach(button => {

    button.addEventListener("click", () => {

      const selectedMode = button.dataset.mode;

      selectMode(selectedMode);

    });

  });

  // ANIMACIÓN DE ENTRADA
  const sections = document.querySelectorAll(
    ".boxing-intro, .boxing-arena-preview, .boxing-modes, .boxing-features"
  );

  sections.forEach((section, index) => {
    section.style.animation = "pixelAppear 0.6s ease both";
    section.style.animationDelay = `${index * 0.12}s`;
  });

  console.log("🥊 MATÍAS BOXING preparado correctamente.");

});
