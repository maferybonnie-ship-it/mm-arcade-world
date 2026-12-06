
/* =========================================
   M&M ARCADE WORLD
   MAIN APPLICATION
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  const soundButton = document.getElementById("soundButton");
  const profileButton = document.getElementById("profileButton");

  /* SOUND BUTTON */

  let soundEnabled = localStorage.getItem("mm_sound");

  if (soundEnabled === null) {
    soundEnabled = "true";
    localStorage.setItem("mm_sound", soundEnabled);
  }

  function updateSoundButton() {
    const enabled = soundEnabled === "true";

    soundButton.textContent = enabled ? "♫" : "♪";
    soundButton.classList.toggle("sound-off", !enabled);
    soundButton.title = enabled ? "Sonido activado" : "Sonido desactivado";
  }

  updateSoundButton();

  soundButton.addEventListener("click", () => {
    soundEnabled = soundEnabled === "true" ? "false" : "true";

    localStorage.setItem("mm_sound", soundEnabled);

    updateSoundButton();
  });

  /* PROFILE BUTTON */

  profileButton.addEventListener("click", () => {
    window.location.href = "perfil.html";
  });

  /* CARD ENTRANCE EFFECT */

  const cards = document.querySelectorAll(".game-card");

  cards.forEach((card, index) => {
    card.style.animationDelay = `${index * 0.12}s`;
  });

  /* SAVE INITIAL PROFILE */

  if (!localStorage.getItem("mm_arcade_profile")) {

    const profile = {
      player: "Mafer",
      level: 1,
      experience: 0,
      coins: 0,
      gamesPlayed: 0,
      achievements: []
    };

    localStorage.setItem(
      "mm_arcade_profile",
      JSON.stringify(profile)
    );
  }

});
