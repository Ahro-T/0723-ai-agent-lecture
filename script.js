(() => {
  "use strict";

  const sections = Array.from(document.querySelectorAll("main .chapter"));
  const navLinks = Array.from(document.querySelectorAll(".primary-nav a"));
  const progressBar = document.querySelector("#reading-progress");
  const currentSectionLabel = document.querySelector("#current-section");
  const sectionCount = document.querySelector("#section-count");
  const menuToggle = document.querySelector("#menu-toggle");
  const presentationToggle = document.querySelector("#presentation-toggle");
  const fullscreenToggle = document.querySelector("#fullscreen-toggle");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let currentIndex = 0;
  let scrollFrame = null;

  function getSectionTitle(section) {
    return section?.dataset.title || "";
  }

  function setCurrentSection(index) {
    const safeIndex = Math.max(0, Math.min(index, sections.length - 1));
    const section = sections[safeIndex];

    if (!section) return;
    currentIndex = safeIndex;
    currentSectionLabel.textContent = getSectionTitle(section);
    sectionCount.textContent = `${safeIndex + 1} / ${sections.length}`;

    navLinks.forEach((link) => {
      const isCurrent = link.getAttribute("href") === `#${section.id}`;
      if (isCurrent) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    const currentLink = navLinks.find(
      (link) => link.getAttribute("href") === `#${section.id}`
    );
    currentLink?.scrollIntoView({
      behavior: reduceMotion.matches ? "auto" : "smooth",
      block: "nearest",
      inline: "center"
    });
  }

  function updateReadingProgress() {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const percentage = scrollable > 0
      ? Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100))
      : 100;
    progressBar.style.width = `${percentage}%`;
  }

  function detectCurrentSection() {
    const headerOffset = document.querySelector(".site-header").offsetHeight;
    const targetLine = headerOffset + (window.innerHeight - headerOffset) * 0.34;
    let closestIndex = 0;
    let closestDistance = Number.POSITIVE_INFINITY;

    sections.forEach((section, index) => {
      const rect = section.getBoundingClientRect();
      const sectionCenter = Math.max(rect.top, Math.min(targetLine, rect.bottom));
      const distance = Math.abs(sectionCenter - targetLine);
      const containsTarget = rect.top <= targetLine && rect.bottom >= targetLine;

      if (containsTarget || distance < closestDistance) {
        closestIndex = index;
        closestDistance = containsTarget ? -1 : distance;
      }
    });

    setCurrentSection(closestIndex);
  }

  function handleScroll() {
    if (scrollFrame !== null) return;
    scrollFrame = window.requestAnimationFrame(() => {
      updateReadingProgress();
      detectCurrentSection();
      scrollFrame = null;
    });
  }

  function closeMenu({ restoreFocus = false } = {}) {
    document.body.classList.remove("menu-open");
    menuToggle.setAttribute("aria-expanded", "false");
    if (restoreFocus) menuToggle.focus();
  }

  function openMenu() {
    document.body.classList.add("menu-open");
    menuToggle.setAttribute("aria-expanded", "true");
    document.querySelector(".primary-nav a")?.focus();
  }

  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", () => closeMenu());
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 760) closeMenu();
    handleScroll();
  });

  function setPresentationMode(enabled) {
    document.body.classList.toggle("presentation-mode", enabled);
    presentationToggle.setAttribute("aria-pressed", String(enabled));
    presentationToggle.textContent = enabled ? "발표 모드 종료" : "발표 모드";
  }

  presentationToggle.addEventListener("click", () => {
    const willEnable = !document.body.classList.contains("presentation-mode");
    setPresentationMode(willEnable);
    sections[currentIndex]?.scrollIntoView({
      behavior: reduceMotion.matches ? "auto" : "smooth",
      block: "start"
    });
  });

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      fullscreenToggle.textContent = "전체화면 불가";
      fullscreenToggle.setAttribute("title", "이 브라우저에서는 전체화면을 시작할 수 없습니다.");
      window.setTimeout(syncFullscreenState, 1800);
    }
  }

  function syncFullscreenState() {
    const isFullscreen = Boolean(document.fullscreenElement);
    document.body.classList.toggle("is-fullscreen", isFullscreen);
    fullscreenToggle.textContent = isFullscreen ? "전체화면 종료" : "전체화면";
    fullscreenToggle.setAttribute("aria-pressed", String(isFullscreen));
  }

  fullscreenToggle.addEventListener("click", toggleFullscreen);
  document.addEventListener("fullscreenchange", syncFullscreenState);

  function isTypingTarget(target) {
    return target instanceof HTMLElement && (
      target.matches("input, textarea, select, button") ||
      target.isContentEditable
    );
  }

  function moveToSection(direction) {
    const nextIndex = Math.max(0, Math.min(currentIndex + direction, sections.length - 1));
    if (nextIndex === currentIndex) return;

    setCurrentSection(nextIndex);
    sections[nextIndex].scrollIntoView({
      behavior: reduceMotion.matches ? "auto" : "smooth",
      block: "start"
    });
    sections[nextIndex].focus({ preventScroll: true });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (document.body.classList.contains("menu-open")) {
        closeMenu({ restoreFocus: true });
      } else if (document.body.classList.contains("presentation-mode")) {
        setPresentationMode(false);
        presentationToggle.focus();
      }
      return;
    }

    if (isTypingTarget(event.target) || event.altKey || event.ctrlKey || event.metaKey) return;

    const nextKeys = ["j", "J", "ArrowDown", "ArrowRight", "PageDown"];
    const previousKeys = ["k", "K", "ArrowUp", "ArrowLeft", "PageUp"];

    if (nextKeys.includes(event.key)) {
      event.preventDefault();
      moveToSection(1);
    } else if (previousKeys.includes(event.key)) {
      event.preventDefault();
      moveToSection(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      setCurrentSection(0);
      sections[0].scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth" });
    } else if (event.key === "End") {
      event.preventDefault();
      setCurrentSection(sections.length - 1);
      sections.at(-1).scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth" });
    }
  });

  // Use-case filter
  const filterButtons = Array.from(document.querySelectorAll(".filter-button"));
  const caseItems = Array.from(document.querySelectorAll(".case-item"));
  const filterStatus = document.querySelector("#filter-status");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      let visibleCount = 0;

      filterButtons.forEach((candidate) => {
        const isActive = candidate === button;
        candidate.classList.toggle("is-active", isActive);
        candidate.setAttribute("aria-pressed", String(isActive));
      });

      caseItems.forEach((item) => {
        const shouldShow = filter === "all" || item.dataset.category === filter;
        item.hidden = !shouldShow;
        if (shouldShow) visibleCount += 1;
      });

      const filterName = button.textContent.trim();
      filterStatus.textContent = `${filterName} ${visibleCount}개 사례를 표시하고 있습니다.`;
    });
  });

  // ROI hypothesis calculator
  const roiForm = document.querySelector("#roi-form");
  const roiFields = [
    {
      input: document.querySelector("#monthly-runs"),
      error: document.querySelector("#monthly-runs-error"),
      label: "월 반복 횟수",
      integer: true
    },
    {
      input: document.querySelector("#minutes-per-run"),
      error: document.querySelector("#minutes-per-run-error"),
      label: "회당 소요 시간"
    },
    {
      input: document.querySelector("#hourly-value"),
      error: document.querySelector("#hourly-value-error"),
      label: "시간당 가치"
    }
  ];
  const savedHours = document.querySelector("#saved-hours");
  const monthlyValue = document.querySelector("#monthly-value");
  const resultExplanation = document.querySelector("#result-explanation");

  roiFields.forEach(({ input, error }) => {
    input.setAttribute("aria-describedby", error.id);
  });

  function validateRoiField(field) {
    const rawValue = field.input.value.trim();
    const value = Number(rawValue);
    const minimum = Number(field.input.min);
    const maximum = Number(field.input.max);
    let message = "";

    if (rawValue === "") {
      message = `${field.label}를 입력하세요.`;
    } else if (!Number.isFinite(value)) {
      message = "유효한 숫자를 입력하세요.";
    } else if (value < minimum) {
      message = `${minimum} 이상의 값을 입력하세요.`;
    } else if (value > maximum) {
      message = "입력값이 너무 큽니다.";
    } else if (field.integer && !Number.isInteger(value)) {
      message = "횟수는 정수로 입력하세요.";
    }

    field.error.textContent = message;
    field.input.setAttribute("aria-invalid", String(Boolean(message)));
    return message ? null : value;
  }

  function clearRoiResult() {
    savedHours.textContent = "—";
    monthlyValue.textContent = "입력값을 확인하세요";
    resultExplanation.textContent = "오류가 표시된 항목을 수정하면 다시 계산할 수 있습니다.";
  }

  roiForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = roiFields.map(validateRoiField);

    if (values.some((value) => value === null)) {
      clearRoiResult();
      roiFields.find((field) => field.input.getAttribute("aria-invalid") === "true")?.input.focus();
      return;
    }

    const [runs, minutes, hourly] = values;
    const hours = (runs * minutes) / 60;
    const value = hours * hourly;
    const hoursFormatter = new Intl.NumberFormat("ko-KR", {
      maximumFractionDigits: 1
    });
    const valueFormatter = new Intl.NumberFormat("ko-KR", {
      style: "currency",
      currency: "KRW",
      maximumFractionDigits: 0
    });

    savedHours.textContent = hoursFormatter.format(hours);
    monthlyValue.textContent = valueFormatter.format(value);
    resultExplanation.textContent = "입력한 반복 업무를 모두 줄였다고 가정한 이론적 상한입니다. 실제 파일럿에서는 절감된 시간과 추가된 검토 시간을 함께 기록하세요.";
  });

  roiFields.forEach((field) => {
    field.input.addEventListener("input", () => {
      if (field.input.getAttribute("aria-invalid") === "true") {
        validateRoiField(field);
      }
    });
  });

  // Local checklist persistence
  const storageKey = "ai-agent-intro-2026-07-23-checklist";
  const checklistInputs = Array.from(document.querySelectorAll("[data-check]"));
  const checkCount = document.querySelector("#check-count");
  const checkMeterBar = document.querySelector("#check-meter-bar");
  const checkMessage = document.querySelector("#check-message");
  const resetChecklist = document.querySelector("#reset-checklist");

  function readSavedChecklist() {
    try {
      const parsed = JSON.parse(window.localStorage.getItem(storageKey) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveChecklist() {
    const state = Object.fromEntries(
      checklistInputs.map((input) => [input.dataset.check, input.checked])
    );
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // The checklist still works for the current page when storage is unavailable.
    }
  }

  function updateChecklistSummary() {
    const completed = checklistInputs.filter((input) => input.checked).length;
    const total = checklistInputs.length;
    const percentage = total ? (completed / total) * 100 : 0;

    checkCount.textContent = `${completed} / ${total}`;
    checkMeterBar.style.width = `${percentage}%`;

    if (completed === 0) {
      checkMessage.textContent = "후보 업무를 고르는 것부터 시작하세요.";
    } else if (completed < total / 2) {
      checkMessage.textContent = "업무와 책임자를 먼저 선명하게 만드는 단계입니다.";
    } else if (completed < total) {
      checkMessage.textContent = "권한, 중단 조건, 검토 일정을 마저 확인하세요.";
    } else {
      checkMessage.textContent = "파일럿 시작 대화에 필요한 기본 항목을 모두 확인했습니다.";
    }
  }

  const savedChecklist = readSavedChecklist();
  checklistInputs.forEach((input) => {
    input.checked = savedChecklist[input.dataset.check] === true;
    input.addEventListener("change", () => {
      saveChecklist();
      updateChecklistSummary();
    });
  });

  resetChecklist.addEventListener("click", () => {
    checklistInputs.forEach((input) => {
      input.checked = false;
    });
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // No persistent state to clear when storage is unavailable.
    }
    updateChecklistSummary();
    checklistInputs[0]?.focus();
  });

  updateChecklistSummary();
  setCurrentSection(0);
  updateReadingProgress();
  window.addEventListener("scroll", handleScroll, { passive: true });
})();
