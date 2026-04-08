import { getState, subscribe } from "./store.js";

const pageSequences = {
  standard: ["configuration", "learning", "results"],
  advanced: ["configuration", "intelligence", "learning", "results"]
};

function normalizeMode(mode) {
  return mode === "advanced" ? "advanced" : "standard";
}

function getSequence(mode) {
  return pageSequences[normalizeMode(mode)];
}

function applyStateClass(element, state) {
  if (!element) {
    return;
  }

  const isWorkflowStep = element.classList.contains("workflow-step");
  const prefix = isWorkflowStep ? "workflow-step--" : "rail-nav__item--";

  ["completed", "current", "next", "upcoming"].forEach((value) => {
    element.classList.remove(`${prefix}${value}`);
  });

  element.classList.add(`${prefix}${state}`);
}

function updateStepElements(currentPage, mode) {
  const sequence = getSequence(mode);
  const currentIndex = sequence.indexOf(currentPage);

  document.body.dataset.workflowMode = normalizeMode(mode);

  document.querySelectorAll("[data-step-key]").forEach((element) => {
    const key = element.dataset.stepKey;
    const visibleIndex = sequence.indexOf(key);
    const isVisible = visibleIndex !== -1;

    element.hidden = !isVisible;
    element.setAttribute("aria-hidden", String(!isVisible));

    if (!isVisible) {
      element.removeAttribute("aria-current");
      return;
    }

    const numberElement = element.querySelector("[data-step-number]");

    if (numberElement) {
      numberElement.textContent = String(visibleIndex + 1).padStart(2, "0");
    }

    let state = "upcoming";

    if (visibleIndex < currentIndex) {
      state = "completed";
    } else if (visibleIndex === currentIndex) {
      state = "current";
    } else if (visibleIndex === currentIndex + 1) {
      state = "next";
    }

    applyStateClass(element, state);

    if (state === "current") {
      element.setAttribute(
        "aria-current",
        element.classList.contains("workflow-step") ? "step" : "page"
      );
    } else {
      element.removeAttribute("aria-current");
    }
  });
}

function updateAdaptiveActions(mode) {
  const nextConfigurationHref =
    normalizeMode(mode) === "advanced" ? "./intelligence.html" : "./learning.html";

  document.querySelectorAll("[data-configuration-next-link]").forEach((link) => {
    if (link instanceof HTMLAnchorElement) {
      link.href = nextConfigurationHref;
    }

    link.textContent =
      normalizeMode(mode) === "advanced"
        ? link.dataset.advancedLabel || "Open Intelligence Stack"
        : link.dataset.standardLabel || "Open Source Learning";
  });

  document.querySelectorAll("[data-configuration-next-action]").forEach((button) => {
    button.textContent =
      normalizeMode(mode) === "advanced"
        ? button.dataset.advancedLabel || "Next: Intelligence Stack"
        : button.dataset.standardLabel || "Next: Source Learning";
  });

  document.querySelectorAll("[data-learning-back-link]").forEach((link) => {
    if (!(link instanceof HTMLAnchorElement)) {
      return;
    }

    link.href =
      normalizeMode(mode) === "advanced" ? "./intelligence.html" : "./index.html";
    link.textContent =
      normalizeMode(mode) === "advanced" ? "Back to Intelligence" : "Back to Configuration";
  });
}

export function getNextRouteFromConfiguration(snapshot = getState()) {
  return normalizeMode(snapshot.configuration.workflowMode) === "advanced"
    ? "./intelligence.html"
    : "./learning.html";
}

export function initializeWorkflowUi(currentPage) {
  function render(snapshot) {
    const mode = normalizeMode(snapshot.configuration.workflowMode);

    updateStepElements(currentPage, mode);
    updateAdaptiveActions(mode);
  }

  subscribe(render);
  render(getState());
}
