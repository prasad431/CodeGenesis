import { initializeConfigurationPage } from "./pages/configurationPage.js";
import { initializeIntelligencePage } from "./pages/intelligencePage.js";
import { initializeLearningPage } from "./pages/learningPage.js";
import { initializeResultsPage } from "./pages/resultsPage.js";

function initializePlatform() {
  const activePage = document.body.dataset.page || "configuration";

  if (activePage === "results") {
    initializeResultsPage();
    return;
  }

  if (activePage === "intelligence") {
    initializeIntelligencePage();
    return;
  }

  if (activePage === "learning") {
    initializeLearningPage();
    return;
  }

  initializeConfigurationPage();
}

initializePlatform();
