import { mountConfigurationModule } from "../modules/configuration/configurationModule.js";
import {
  getArchitectureOption,
  getDeploymentTargetOption,
  getIde,
  getOperatingSystem,
  getProjectTypeOption
} from "../data/systemOptions.js";
import { getLanguageProfile } from "../data/languageProfiles.js";
import { getState, subscribe } from "../core/store.js";
import {
  getNextRouteFromConfiguration,
  initializeWorkflowUi
} from "../core/workflowUi.js";

function renderConfigurationProgress(container, snapshot) {
  if (!container) {
    return;
  }

  const configuration = snapshot.configuration;
  const operatingSystem = getOperatingSystem(configuration.operatingSystemId);
  const ide = getIde(configuration.ideId);
  const projectType = getProjectTypeOption(configuration.projectType);
  const architecture = getArchitectureOption(configuration.architecture);
  const language = getLanguageProfile(configuration.primaryLanguageId);
  const deploymentTarget = getDeploymentTargetOption(configuration.deploymentTarget);

  container.innerHTML = `
    <strong>${operatingSystem?.name || "Platform"} / ${language?.name || "Runtime"}</strong>
    <span>
      Configured with ${ide?.name || "the selected IDE"}, ${projectType?.value || configuration.projectType},
      ${architecture?.value || configuration.architecture}, and
      ${deploymentTarget?.value || configuration.deploymentTarget}. ${
        configuration.workflowMode === "advanced"
          ? "Continue to the advanced intelligence setup next."
          : "Continue directly to source learning next."
      }
    </span>
  `;
}

function bindNextNavigation(actions) {
  actions.forEach((action) => {
    action.addEventListener("click", () => {
      window.location.href = getNextRouteFromConfiguration();
    });
  });
}

export function initializeConfigurationPage() {
  mountConfigurationModule({ mode: "configuration" });
  initializeWorkflowUi("configuration");

  const configurationProgress = document.querySelector("#configurationPageStatus");
  const nextStepActions = Array.from(
    document.querySelectorAll('[data-action="open-next-stage"]')
  );

  bindNextNavigation(nextStepActions);

  subscribe((snapshot) => {
    renderConfigurationProgress(configurationProgress, snapshot);
  });

  renderConfigurationProgress(configurationProgress, getState());
}
