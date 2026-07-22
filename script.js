(() => {
  "use strict";

  const body = document.body;
  const sections = [...document.querySelectorAll(".chapter")];
  const links = [...document.querySelectorAll(".site-header nav a")];
  const progress = document.querySelector(".progress span");
  const presentButton = document.querySelector("#present-toggle");
  const routeButtons = [...document.querySelectorAll(".route-button")];
  const routePanels = [...document.querySelectorAll(".route-panel")];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let currentIndex = 0;

  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = `${max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0}%`;
  }

  const observer = new IntersectionObserver((entries) => {
    const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;
    currentIndex = sections.indexOf(visible.target);
    links.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === `#${visible.target.id}`));
  }, { rootMargin: "-25% 0px -55%", threshold: [0.05, 0.25, 0.5] });

  sections.forEach((section) => observer.observe(section));
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();

  routeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const route = button.dataset.route;
      routeButtons.forEach((candidate) => {
        const active = candidate === button;
        candidate.classList.toggle("active", active);
        candidate.setAttribute("aria-pressed", String(active));
      });
      routePanels.forEach((panel) => {
        const active = panel.dataset.panel === route;
        panel.classList.toggle("active", active);
        panel.hidden = !active;
      });
    });
  });

  function setPresentation(enabled) {
    body.classList.toggle("presentation", enabled);
    presentButton.setAttribute("aria-pressed", String(enabled));
    presentButton.textContent = enabled ? "발표 종료" : "발표 모드";
  }

  presentButton.addEventListener("click", () => {
    const enabled = !body.classList.contains("presentation");
    setPresentation(enabled);
    sections[currentIndex]?.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth" });
  });

  function move(direction) {
    currentIndex = Math.max(0, Math.min(sections.length - 1, currentIndex + direction));
    sections[currentIndex].scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
    sections[currentIndex].focus({ preventScroll: true });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && body.classList.contains("presentation")) {
      setPresentation(false);
      presentButton.focus();
      return;
    }
    if (!body.classList.contains("presentation")) return;
    if (event.target instanceof HTMLElement && event.target.matches("button, a, input, textarea")) return;

    if (["ArrowRight", "ArrowDown", "PageDown", "j", "J"].includes(event.key)) {
      event.preventDefault();
      move(1);
    } else if (["ArrowLeft", "ArrowUp", "PageUp", "k", "K"].includes(event.key)) {
      event.preventDefault();
      move(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      currentIndex = 0;
      sections[0].scrollIntoView();
    } else if (event.key === "End") {
      event.preventDefault();
      currentIndex = sections.length - 1;
      sections.at(-1).scrollIntoView();
    }
  });
})();
