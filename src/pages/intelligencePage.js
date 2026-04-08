import { mountConfigurationModule } from "../modules/configuration/configurationModule.js";
import {
  getAiProviderOption,
  getRetrievalStrategyOption,
  getVectorDatabaseOption
} from "../data/systemOptions.js";
import { getState, subscribe, updateConfiguration } from "../core/store.js";
import { initializeWorkflowUi } from "../core/workflowUi.js";

function renderIntelligenceProgress(container, snapshot) {
  if (!container) {
    return;
  }

  const configuration = snapshot.configuration;
  const aiProvider = getAiProviderOption(configuration.aiProviderId);
  const vectorDatabase = getVectorDatabaseOption(configuration.vectorDatabaseId);
  const retrievalStrategy = getRetrievalStrategyOption(configuration.retrievalStrategy);

  container.innerHTML = `
    <strong>${aiProvider?.name || "AI stack"} / ${vectorDatabase?.name || "Vector store"}</strong>
    <span>
      Analysis uses ${configuration.analysisModel}, embeddings use ${configuration.embeddingModel},
      and retrieval is aligned to ${retrievalStrategy?.value || configuration.retrievalStrategy}.
      ${configuration.intelligenceConfirmed ? "Source learning is unlocked." : "Confirm these choices to unlock source learning."}
    </span>
  `;
}

function bindLearningNavigation(actions) {
  actions.forEach((action) => {
    action.addEventListener("click", () => {
      updateConfiguration({ intelligenceConfirmed: true });
      window.location.href = "./learning.html";
    });
  });
}

export function initializeIntelligencePage() {
  const initialState = getState();

  if (initialState.configuration.workflowMode !== "advanced") {
    window.location.href = "./learning.html";
    return;
  }

  mountConfigurationModule({ mode: "intelligence" });
  initializeWorkflowUi("intelligence");

  const intelligenceProgress = document.querySelector("#intelligencePageStatus");
  const nextStepActions = Array.from(
    document.querySelectorAll('[data-action="open-learning"]')
  );

  bindLearningNavigation(nextStepActions);

  subscribe((snapshot) => {
    renderIntelligenceProgress(intelligenceProgress, snapshot);
  });

  renderIntelligenceProgress(intelligenceProgress, initialState);
}
