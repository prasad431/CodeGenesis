import { mountGeneratorModule } from "../modules/generator/generatorModule.js";
import { mountLearnerModule } from "../modules/learner/learnerModule.js";
import {
  getAiProviderOption,
  getArchitectureOption,
  getDeploymentTargetOption,
  getIde,
  getOperatingSystem,
  getProjectTypeOption,
  getVectorDatabaseOption
} from "../data/systemOptions.js";
import { getLanguageProfile } from "../data/languageProfiles.js";
import { getState, subscribe } from "../core/store.js";
import { initializeWorkflowUi } from "../core/workflowUi.js";

function renderLearningPipelineStatus(container, snapshot) {
  if (!container) {
    return;
  }

  const operatingSystem = getOperatingSystem(snapshot.configuration.operatingSystemId);
  const ide = getIde(snapshot.configuration.ideId);
  const projectType = getProjectTypeOption(snapshot.configuration.projectType);
  const architecture = getArchitectureOption(snapshot.configuration.architecture);
  const sourceLanguage = getLanguageProfile(snapshot.learning.sourceLanguageId);
  const targetLanguage = getLanguageProfile(snapshot.generation.targetLanguageId);
  const deploymentTarget = getDeploymentTargetOption(snapshot.configuration.deploymentTarget);
  const aiProvider = getAiProviderOption(snapshot.configuration.aiProviderId);
  const vectorDatabase = getVectorDatabaseOption(snapshot.configuration.vectorDatabaseId);
  const intelligenceSummary =
    snapshot.configuration.workflowMode === "advanced"
      ? `Intelligence is running through ${aiProvider?.name || "the selected AI provider"} and ${vectorDatabase?.name || "the selected vector store"}.`
      : "Standard mode is active, so source learning is using the managed intelligence defaults.";

  container.innerHTML = `
    <strong>${sourceLanguage?.name || "Source"} -> ${targetLanguage?.name || "Target"}</strong>
    <span>
      Environment is set to ${operatingSystem?.name || "the selected operating system"} with
      ${ide?.name || "the current IDE"}. Current scope is
      ${projectType?.value || snapshot.configuration.projectType} using
      ${architecture?.value || snapshot.configuration.architecture},
      prepared for ${deploymentTarget?.value || snapshot.configuration.deploymentTarget}.
      ${intelligenceSummary}
    </span>
  `;
}

function bindResultsNavigation(actions, learnerModule, generatorModule) {
  actions.forEach((action) => {
    action.addEventListener("click", () => {
      learnerModule?.runLearningCycle();
      generatorModule?.runGenerationCycle();
      window.location.href = "./results.html";
    });
  });
}

export function initializeLearningPage() {
  const initialState = getState();

  if (
    initialState.configuration.workflowMode === "advanced" &&
    !initialState.configuration.intelligenceConfirmed
  ) {
    window.location.href = "./intelligence.html";
    return;
  }

  initializeWorkflowUi("learning");
  const learnerModule = mountLearnerModule();
  const generatorModule = mountGeneratorModule();
  const learningPipelineStatus = document.querySelector("#learningPageStatus");
  const nextStepActions = Array.from(
    document.querySelectorAll('[data-action="open-results"]')
  );

  bindResultsNavigation(nextStepActions, learnerModule, generatorModule);

  subscribe((snapshot) => {
    renderLearningPipelineStatus(learningPipelineStatus, snapshot);
  });

  renderLearningPipelineStatus(learningPipelineStatus, initialState);
}
