const intro = document.querySelector(".invitation-intro");
const openInvitation = intro.querySelector(".envelope-seal");
const invitationTitle = document.querySelector("#hero-title");
const musicToggle = document.querySelector(".music-toggle");
const invitationAudio = document.querySelector(".invitation-audio");
const musicStatus = document.querySelector(".music-status");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
invitationAudio.volume = 0.45;

function playMusic() {
  musicStatus.hidden = true;
  invitationAudio.play().catch(() => {
    musicStatus.textContent = "Чтобы включить музыку, нажмите кнопку «♫».";
    musicStatus.hidden = false;
  });
}

function updateMusicButton() {
  const playing = !invitationAudio.paused;
  musicToggle.setAttribute("aria-pressed", String(playing));
  const label = playing ? "Выключить музыку" : "Включить музыку";
  musicToggle.setAttribute("aria-label", label);
  musicToggle.querySelector("span").textContent = label;
}

invitationAudio.addEventListener("play", updateMusicButton);
invitationAudio.addEventListener("pause", updateMusicButton);
invitationAudio.addEventListener("error", () => {
  musicStatus.textContent = "Музыка не загрузилась. Проверьте подключение и нажмите «♫» ещё раз.";
  musicStatus.hidden = false;
});

if (typeof intro.showModal === "function" && !location.hash) {
  intro.addEventListener("close", () => invitationTitle.focus({ preventScroll: true }));
  openInvitation.addEventListener("click", async () => {
    playMusic();
    openInvitation.disabled = true;
    intro.classList.add("is-opening");
    const animation = intro.getAnimations?.()[0];
    if (animation) await animation.finished.catch(() => {});
    if (intro.open) intro.close();
  }, { once: true });
  intro.showModal();
}

if ("IntersectionObserver" in window && !reduceMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.body.classList.add("motion-ready");
  document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));
  reduceMotion.addEventListener("change", () => {
    if (reduceMotion.matches) {
      document.body.classList.remove("motion-ready");
      observer.disconnect();
    }
  });
}

musicToggle.addEventListener("click", () => {
  if (invitationAudio.paused) playMusic();
  else invitationAudio.pause();
});
