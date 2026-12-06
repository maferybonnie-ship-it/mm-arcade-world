
/* =========================================
   M&M ARCADE WORLD
   PLAYER PROFILE SYSTEM
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  const playerName = document.getElementById("playerName");
  const playerLevel = document.getElementById("playerLevel");
  const experienceText = document.getElementById("experienceText");
  const experienceFill = document.getElementById("experienceFill");

  const playerCoins = document.getElementById("playerCoins");
  const gamesPlayed = document.getElementById("gamesPlayed");
  const achievementCount = document.getElementById("achievementCount");

  const achievementsList = document.getElementById("achievementsList");

  /* LOAD PROFILE */

  function loadProfile() {

    let profile;

    try {
      profile = JSON.parse(
        localStorage.getItem("mm_arcade_profile")
      );
    } catch (error) {
      profile = null;
    }

    if (!profile || typeof profile !== "object") {
      profile = {
        player: "Mafer",
        level: 1,
        experience: 0,
        coins: 0,
        gamesPlayed: 0,
        achievements: []
      };
    }

    profile.player = profile.player || "Mafer";
    profile.level = Math.max(1, Number(profile.level) || 1);
    profile.experience = Math.max(0, Number(profile.experience) || 0);
    profile.coins = Math.max(0, Number(profile.coins) || 0);
    profile.gamesPlayed = Math.max(0, Number(profile.gamesPlayed) || 0);

    if (!Array.isArray(profile.achievements)) {
      profile.achievements = [];
    }

    localStorage.setItem(
      "mm_arcade_profile",
      JSON.stringify(profile)
    );

    return profile;
  }

  /* EXPERIENCE SYSTEM */

  function getExperienceRequired(level) {
    return level * 100;
  }

  function updateLevel(profile) {

    while (
      profile.experience >= getExperienceRequired(profile.level)
    ) {
      profile.experience -= getExperienceRequired(profile.level);
      profile.level++;
    }

  }

  /* RENDER PROFILE */

  function renderProfile() {

    const profile = loadProfile();

    updateLevel(profile);

    const requiredXP = getExperienceRequired(profile.level);

    const progress = Math.min(
      100,
      (profile.experience / requiredXP) * 100
    );

    playerName.textContent = profile.player.toUpperCase();
    playerLevel.textContent = profile.level;

    experienceText.textContent =
      `${profile.experience} / ${requiredXP} XP`;

    experienceFill.style.width = `${progress}%`;

    playerCoins.textContent = profile.coins;
    gamesPlayed.textContent = profile.gamesPlayed;
    achievementCount.textContent = profile.achievements.length;

    renderAchievements(profile.achievements);

    localStorage.setItem(
      "mm_arcade_profile",
      JSON.stringify(profile)
    );

  }

  /* ACHIEVEMENTS */

  function renderAchievements(achievements) {

    achievementsList.innerHTML = "";

    if (achievements.length === 0) {

      const emptyMessage = document.createElement("p");

      emptyMessage.className = "empty-achievements";
      emptyMessage.textContent =
        "Your adventures are waiting. Start playing to unlock achievements!";

      achievementsList.appendChild(emptyMessage);

      return;
    }

    achievements.forEach((achievement) => {

      const card = document.createElement("article");
      card.className = "achievement-card";

      const icon = document.createElement("span");
      icon.className = "achievement-icon";
      icon.textContent = achievement.icon || "🏆";

      const info = document.createElement("div");
      info.className = "achievement-info";

      const title = document.createElement("h3");
      title.textContent = achievement.name || "Achievement";

      const description = document.createElement("p");
      description.textContent =
        achievement.description || "Achievement unlocked!";

      info.appendChild(title);
      info.appendChild(description);

      card.appendChild(icon);
      card.appendChild(info);

      achievementsList.appendChild(card);

    });

  }

  /* INITIALIZE */

  renderProfile();

  /* UPDATE WHEN RETURNING TO PROFILE */

  window.addEventListener("pageshow", renderProfile);

});
