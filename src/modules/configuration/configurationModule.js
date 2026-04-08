import { renderChoiceCards, getChoiceCardValue } from "../../core/choiceCards.js";
import {
  architectureCatalog,
  deploymentTargetCatalog,
  getAiProviderOption,
  getArchitectureOption,
  getDeploymentTargetOption,
  getIde,
  getOperatingSystem,
  getProjectTypeOption,
  getRetrievalStrategyOption,
  getVectorDatabaseOption,
  projectTypeCatalog,
  retrievalStrategyCatalog,
  systemOptions,
  vectorDatabaseCatalog,
  workflowModeCatalog
} from "../../data/systemOptions.js";
import {
  getLanguageProfile,
  languageProfiles
} from "../../data/languageProfiles.js";
import {
  getState,
  subscribe,
  updateConfiguration,
  updateGeneration,
  updateLearning
} from "../../core/store.js";

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function populateSelect(selectElement, options, selectedValue, getValue, getLabel) {
  if (!selectElement) {
    return;
  }

  const normalizedOptions = Array.isArray(options) ? options : [];

  selectElement.innerHTML = normalizedOptions
    .map((option) => {
      const value = getValue(option);
      const label = getLabel(option);
      const selected = value === selectedValue ? " selected" : "";

      return `<option value="${escapeHtml(value)}"${selected}>${escapeHtml(label)}</option>`;
    })
    .join("");
}

function renderBadges(container, labels) {
  if (!container) {
    return;
  }

  container.innerHTML = labels
    .filter(Boolean)
    .map((label) => `<div class="chip">${escapeHtml(label)}</div>`)
    .join("");
}

function renderStackList(container, items) {
  if (!container) {
    return;
  }

  container.innerHTML = items
    .map(
      (item) => `
        <article class="stack-list__item">
          <strong>${escapeHtml(item.title)}</strong>
          <span>${escapeHtml(item.body)}</span>
        </article>
      `
    )
    .join("");
}

function renderCallout(container, title, body) {
  if (!container) {
    return;
  }

  container.innerHTML = `
    <strong>${escapeHtml(title)}</strong>
    <span>${escapeHtml(body)}</span>
  `;
}

function resolveVersion(profile, version) {
  if (!profile) {
    return version;
  }

  return profile.versions.includes(version) ? version : profile.versions[0];
}

function syncLanguagePreferences(languageId, version) {
  const profile = getLanguageProfile(languageId) || languageProfiles[0];
  const resolvedVersion = resolveVersion(profile, version);

  updateLearning({
    sourceLanguageId: profile.id,
    sourceLanguageVersion: resolvedVersion,
    sampleId: profile.samples[0]?.id || ""
  });

  updateGeneration({
    targetLanguageId: profile.id,
    targetLanguageVersion: resolvedVersion
  });
}

function getVisibleDecisionCount(mode, elements, reviewItems) {
  if (mode === "configuration") {
    return [
      elements.workflowModeCards,
      elements.operatingSystemCards,
      elements.ideCards,
      elements.projectTypeCards,
      elements.primaryLanguageCards,
      elements.deploymentTargetCards
    ].filter(Boolean).length;
  }

  if (mode === "intelligence") {
    return [
      elements.aiProviderCards,
      elements.analysisModelSelect,
      elements.embeddingModelSelect,
      elements.vectorDatabaseCards,
      elements.retrievalStrategyCards
    ].filter(Boolean).length;
  }

  return reviewItems.length;
}

function buildConfigurationItems(configuration) {
  const operatingSystem = getOperatingSystem(configuration.operatingSystemId);
  const ide = getIde(configuration.ideId);
  const projectType = getProjectTypeOption(configuration.projectType);
  const architecture = getArchitectureOption(configuration.architecture);
  const language = getLanguageProfile(configuration.primaryLanguageId);
  const deploymentTarget = getDeploymentTargetOption(configuration.deploymentTarget);

  return [
    {
      title: "Workflow mode",
      body: configuration.workflowMode === "advanced" ? "Advanced mode" : "Standard mode"
    },
    {
      title: "Operating environment",
      body: `${operatingSystem?.name || configuration.operatingSystemId} ${configuration.operatingSystemVersion}`
    },
    {
      title: "Engineering workspace",
      body: `${ide?.name || configuration.ideId} ${configuration.ideVersion} with ${configuration.virtualDevice}`
    },
    {
      title: "Project blueprint",
      body: `${projectType?.value || configuration.projectType} using ${architecture?.value || configuration.architecture}`
    },
    {
      title: "Default language",
      body: `${language?.name || configuration.primaryLanguageId} ${configuration.primaryLanguageVersion}`
    },
    {
      title: "Delivery posture",
      body: deploymentTarget?.value || configuration.deploymentTarget
    }
  ];
}

function buildIntelligenceItems(configuration) {
  const aiProvider = getAiProviderOption(configuration.aiProviderId);
  const vectorDatabase = getVectorDatabaseOption(configuration.vectorDatabaseId);
  const retrievalStrategy = getRetrievalStrategyOption(configuration.retrievalStrategy);

  return [
    {
      title: "AI provider",
      body: aiProvider?.name || configuration.aiProviderId
    },
    {
      title: "Analysis model",
      body: configuration.analysisModel
    },
    {
      title: "Embedding model",
      body: configuration.embeddingModel
    },
    {
      title: "Vector store",
      body: vectorDatabase?.name || configuration.vectorDatabaseId
    },
    {
      title: "Retrieval strategy",
      body: retrievalStrategy?.value || configuration.retrievalStrategy
    }
  ];
}

function renderSummary(elements, snapshot, mode) {
  const configuration = snapshot.configuration;
  const operatingSystem = getOperatingSystem(configuration.operatingSystemId);
  const ide = getIde(configuration.ideId);
  const projectType = getProjectTypeOption(configuration.projectType);
  const architecture = getArchitectureOption(configuration.architecture);
  const language = getLanguageProfile(configuration.primaryLanguageId);
  const deploymentTarget = getDeploymentTargetOption(configuration.deploymentTarget);
  const aiProvider = getAiProviderOption(configuration.aiProviderId);
  const vectorDatabase = getVectorDatabaseOption(configuration.vectorDatabaseId);
  const retrievalStrategy = getRetrievalStrategyOption(configuration.retrievalStrategy);

  const configurationItems = buildConfigurationItems(configuration);
  const intelligenceItems = buildIntelligenceItems(configuration);
  const reviewItems =
    mode === "intelligence"
      ? intelligenceItems
      : mode === "configuration"
        ? configurationItems
        : [...configurationItems, ...intelligenceItems];

  const visibleDecisionCount = getVisibleDecisionCount(mode, elements, reviewItems);
  const selectedDecisionCount = reviewItems.filter((item) => item.body).length;

  if (elements.selectionReadinessValue) {
    elements.selectionReadinessValue.textContent = `${selectedDecisionCount}/${visibleDecisionCount || reviewItems.length}`;
  }

  if (elements.selectionProfileValue) {
    elements.selectionProfileValue.textContent =
      mode === "intelligence"
        ? `${aiProvider?.name || "AI"} / ${vectorDatabase?.name || "Vector"}`
        : `${projectType?.value || "Platform"} / ${architecture?.value || "Architecture"}`;
  }

  const badges =
    mode === "intelligence"
      ? [
          aiProvider?.name,
          configuration.analysisModel,
          configuration.embeddingModel,
          vectorDatabase?.name,
          retrievalStrategy?.value
        ]
      : [
          operatingSystem ? `${operatingSystem.name} ${configuration.operatingSystemVersion}` : "",
          ide ? `${ide.name} ${configuration.ideVersion}` : "",
          configuration.virtualDevice,
          projectType?.value,
          architecture?.value,
          language ? `${language.name} ${configuration.primaryLanguageVersion}` : "",
          deploymentTarget?.value
        ];

  renderBadges(elements.environmentBadges, badges);
  renderStackList(elements.configurationChecklist, reviewItems);

  if (elements.configurationSummary) {
    const paragraphs =
      mode === "intelligence"
        ? [
            `The code understanding stack is aligned to ${aiProvider?.name || "the selected AI provider"} using ${configuration.analysisModel} for reasoning and ${configuration.embeddingModel} for semantic indexing.`,
            `${vectorDatabase?.name || "The chosen vector database"} is positioned to persist code meaning under ${retrievalStrategy?.value || configuration.retrievalStrategy}.`,
            configuration.intelligenceConfirmed
              ? "This intelligence configuration is confirmed and ready for source learning."
              : "Confirm this intelligence configuration before entering source learning."
          ]
        : [
            `The environment is centered on ${operatingSystem?.name || "the selected platform"} with ${ide?.name || "the selected IDE"} and ${configuration.virtualDevice} as the primary validation lane.`,
            `${projectType?.value || configuration.projectType} is paired with ${architecture?.value || configuration.architecture} and ${language?.name || configuration.primaryLanguageId} ${configuration.primaryLanguageVersion} as the default implementation profile.`,
            `Initial delivery is tuned for ${deploymentTarget?.value || configuration.deploymentTarget}.`
          ];

    elements.configurationSummary.innerHTML = paragraphs
      .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
      .join("");
  }
}

function renderRecommendations(elements, configuration) {
  const operatingSystem = getOperatingSystem(configuration.operatingSystemId);
  const ide = getIde(configuration.ideId);
  const projectType = getProjectTypeOption(configuration.projectType);
  const language = getLanguageProfile(configuration.primaryLanguageId);
  const deploymentTarget = getDeploymentTargetOption(configuration.deploymentTarget);
  const aiProvider = getAiProviderOption(configuration.aiProviderId);
  const vectorDatabase = getVectorDatabaseOption(configuration.vectorDatabaseId);
  const retrievalStrategy = getRetrievalStrategyOption(configuration.retrievalStrategy);
  const workflowModeLabel =
    configuration.workflowMode === "advanced" ? "Advanced mode" : "Standard mode";

  renderCallout(
    elements.workflowModeRecommendation,
    workflowModeLabel,
    configuration.workflowMode === "advanced"
      ? "The dedicated intelligence stage will be visible, and source learning will wait until those expert selections are confirmed."
      : "The workflow stays streamlined and uses the managed intelligence defaults without showing the separate intelligence step."
  );

  renderCallout(
    elements.workspaceRecommendation,
    `${ide?.name || "Workspace"} on ${operatingSystem?.name || "platform"}`,
    `${configuration.virtualDevice} is set as the default validation lane for ${projectType?.value || configuration.projectType.toLowerCase()}.`
  );

  renderCallout(
    elements.languageRecommendation,
    language?.tagline || "Default platform language",
    `${language?.name || configuration.primaryLanguageId} ${configuration.primaryLanguageVersion} will seed source and target preferences for the next stages.`
  );

  renderCallout(
    elements.intelligenceRecommendation,
    configuration.workflowMode === "advanced"
      ? `${aiProvider?.name || "Configured AI"} with ${vectorDatabase?.name || "vector memory"}`
      : "Managed intelligence defaults",
    configuration.workflowMode === "advanced"
      ? `${configuration.analysisModel} plus ${configuration.embeddingModel} will feed ${retrievalStrategy?.value || configuration.retrievalStrategy} during code syntax and logic understanding.`
      : "Advanced controls are hidden in Standard mode. Switch to Advanced if you want to customize the reasoning stack."
  );

  renderCallout(
    elements.intelligenceConfirmation,
    configuration.intelligenceConfirmed ? "Source learning unlocked" : "Confirmation required",
    configuration.intelligenceConfirmed
      ? "This intelligence stack is confirmed. Continue to source learning when ready."
      : configuration.workflowMode === "advanced"
        ? "Review the AI provider, models, vector store, and retrieval strategy, then continue to unlock source learning."
        : "Standard mode keeps the intelligence stage hidden and uses the managed defaults automatically."
  );
}

function renderMetrics() {
  const languageProfileCount = document.querySelector("#languageProfileCount");
  const aiProviderCount = document.querySelector("#aiProviderCount");
  const vectorDatabaseCount = document.querySelector("#vectorDatabaseCount");

  if (languageProfileCount) {
    languageProfileCount.textContent = String(languageProfiles.length);
  }

  if (aiProviderCount) {
    aiProviderCount.textContent = String(systemOptions.aiProviders.length);
  }

  if (vectorDatabaseCount) {
    vectorDatabaseCount.textContent = String(vectorDatabaseCatalog.length);
  }
}

function renderCardGroups(elements, configuration) {
  const operatingSystem = getOperatingSystem(configuration.operatingSystemId);
  const ide = getIde(configuration.ideId);
  const language = getLanguageProfile(configuration.primaryLanguageId);
  const aiProvider = getAiProviderOption(configuration.aiProviderId);

  if (elements.workflowModeCards) {
    renderChoiceCards({
      container: elements.workflowModeCards,
      options: workflowModeCatalog,
      selectedValue: configuration.workflowMode || "standard",
      variant: "board",
      getValue: (option) => option.value,
      getTitle: (option) => option.value === "advanced" ? "Advanced" : "Standard",
      getMeta: (option) => option.tagline,
      getDescription: (option) => option.description
    });
  }

  if (elements.operatingSystemCards) {
    renderChoiceCards({
      container: elements.operatingSystemCards,
      options: systemOptions.operatingSystems,
      selectedValue: configuration.operatingSystemId,
      variant: "board",
      getValue: (option) => option.id,
      getTitle: (option) => option.name,
      getMeta: (option) => option.tagline,
      getDescription: (option) => option.description
    });
  }

  populateSelect(
    elements.operatingSystemVersionSelect,
    operatingSystem?.versions || [],
    configuration.operatingSystemVersion,
    (option) => option,
    (option) => option
  );

  if (elements.ideCards) {
    renderChoiceCards({
      container: elements.ideCards,
      options: systemOptions.ides,
      selectedValue: configuration.ideId,
      variant: "board",
      getValue: (option) => option.id,
      getTitle: (option) => option.name,
      getMeta: (option) => option.tagline,
      getDescription: (option) => option.description
    });
  }

  populateSelect(
    elements.ideVersionSelect,
    ide?.versions || [],
    configuration.ideVersion,
    (option) => option,
    (option) => option
  );

  populateSelect(
    elements.virtualDeviceSelect,
    ide?.virtualDevices || [],
    configuration.virtualDevice,
    (option) => option,
    (option) => option
  );

  if (elements.projectTypeCards) {
    renderChoiceCards({
      container: elements.projectTypeCards,
      options: projectTypeCatalog,
      selectedValue: configuration.projectType,
      variant: "board",
      getValue: (option) => option.value,
      getTitle: (option) => option.value,
      getMeta: (option) => option.tagline,
      getDescription: (option) => option.description
    });
  }

  if (elements.architectureCards) {
    renderChoiceCards({
      container: elements.architectureCards,
      options: architectureCatalog,
      selectedValue: configuration.architecture,
      variant: "board",
      getValue: (option) => option.value,
      getTitle: (option) => option.value,
      getMeta: (option) => option.tagline,
      getDescription: (option) => option.description
    });
  }

  if (elements.primaryLanguageCards) {
    renderChoiceCards({
      container: elements.primaryLanguageCards,
      options: languageProfiles,
      selectedValue: configuration.primaryLanguageId,
      variant: "board",
      getValue: (option) => option.id,
      getTitle: (option) => option.name,
      getMeta: (option) => option.tagline,
      getDescription: (option) => option.description
    });
  }

  populateSelect(
    elements.primaryLanguageVersionSelect,
    language?.versions || [],
    configuration.primaryLanguageVersion,
    (option) => option,
    (option) => option
  );

  if (elements.aiProviderCards) {
    renderChoiceCards({
      container: elements.aiProviderCards,
      options: systemOptions.aiProviders,
      selectedValue: configuration.aiProviderId,
      variant: "board",
      getValue: (option) => option.id,
      getTitle: (option) => option.name,
      getMeta: (option) => option.tagline,
      getDescription: (option) => option.description
    });
  }

  populateSelect(
    elements.analysisModelSelect,
    aiProvider?.analysisModels || [],
    configuration.analysisModel,
    (option) => option,
    (option) => option
  );

  populateSelect(
    elements.embeddingModelSelect,
    aiProvider?.embeddingModels || [],
    configuration.embeddingModel,
    (option) => option,
    (option) => option
  );

  if (elements.vectorDatabaseCards) {
    renderChoiceCards({
      container: elements.vectorDatabaseCards,
      options: vectorDatabaseCatalog,
      selectedValue: configuration.vectorDatabaseId,
      variant: "board",
      getValue: (option) => option.id,
      getTitle: (option) => option.name,
      getMeta: (option) => option.tagline,
      getDescription: (option) => option.description
    });
  }

  if (elements.retrievalStrategyCards) {
    renderChoiceCards({
      container: elements.retrievalStrategyCards,
      options: retrievalStrategyCatalog,
      selectedValue: configuration.retrievalStrategy,
      variant: "board",
      getValue: (option) => option.value,
      getTitle: (option) => option.value,
      getMeta: (option) => option.tagline,
      getDescription: (option) => option.description
    });
  }

  if (elements.deploymentTargetCards) {
    renderChoiceCards({
      container: elements.deploymentTargetCards,
      options: deploymentTargetCatalog,
      selectedValue: configuration.deploymentTarget,
      variant: "board",
      getValue: (option) => option.value,
      getTitle: (option) => option.value,
      getMeta: (option) => option.tagline,
      getDescription: (option) => option.description
    });
  }
}

export function mountConfigurationModule({ mode = "all" } = {}) {
  const elements = {
    operatingSystemCards: document.querySelector("#operatingSystemCards"),
    operatingSystemVersionSelect: document.querySelector("#operatingSystemVersionSelect"),
    virtualDeviceSelect: document.querySelector("#virtualDeviceSelect"),
    ideCards: document.querySelector("#ideCards"),
    ideVersionSelect: document.querySelector("#ideVersionSelect"),
    projectTypeCards: document.querySelector("#projectTypeCards"),
    architectureCards: document.querySelector("#architectureCards"),
    primaryLanguageCards: document.querySelector("#primaryLanguageCards"),
    primaryLanguageVersionSelect: document.querySelector("#primaryLanguageVersionSelect"),
    aiProviderCards: document.querySelector("#aiProviderCards"),
    analysisModelSelect: document.querySelector("#analysisModelSelect"),
    embeddingModelSelect: document.querySelector("#embeddingModelSelect"),
    vectorDatabaseCards: document.querySelector("#vectorDatabaseCards"),
    retrievalStrategyCards: document.querySelector("#retrievalStrategyCards"),
    deploymentTargetCards: document.querySelector("#deploymentTargetCards"),
    workflowModeCards: document.querySelector("#workflowModeCards"),
    environmentBadges: document.querySelector("#environmentBadges"),
    configurationChecklist: document.querySelector("#configurationChecklist"),
    configurationSummary: document.querySelector("#configurationSummary"),
    selectionReadinessValue: document.querySelector("#selectionReadinessValue"),
    selectionProfileValue: document.querySelector("#selectionProfileValue"),
    workspaceRecommendation: document.querySelector("#workspaceRecommendation"),
    languageRecommendation: document.querySelector("#languageRecommendation"),
    workflowModeRecommendation: document.querySelector("#workflowModeRecommendation"),
    intelligenceRecommendation: document.querySelector("#intelligenceRecommendation"),
    intelligenceConfirmation: document.querySelector("#intelligenceConfirmation")
  };

  const hasAnyControl = Object.values(elements).some(Boolean);

  if (!hasAnyControl) {
    return null;
  }

  function render(snapshot) {
    renderCardGroups(elements, snapshot.configuration);
    renderSummary(elements, snapshot, mode);
    renderRecommendations(elements, snapshot.configuration);
    renderMetrics();
  }

  if (elements.operatingSystemCards) {
    elements.operatingSystemCards.addEventListener("click", (event) => {
      const nextOperatingSystemId = getChoiceCardValue(event);

      if (!nextOperatingSystemId) {
        return;
      }

      const operatingSystem = getOperatingSystem(nextOperatingSystemId);

      updateConfiguration({
        operatingSystemId: nextOperatingSystemId,
        operatingSystemVersion: operatingSystem?.versions[0] || ""
      });
    });
  }

  if (elements.workflowModeCards) {
    elements.workflowModeCards.addEventListener("click", (event) => {
      const nextWorkflowMode = getChoiceCardValue(event);

      if (!nextWorkflowMode) {
        return;
      }

      updateConfiguration({
        workflowMode: nextWorkflowMode,
        intelligenceConfirmed: nextWorkflowMode === "advanced" ? false : true
      });
    });
  }

  elements.operatingSystemVersionSelect?.addEventListener("change", () => {
    updateConfiguration({
      operatingSystemVersion: elements.operatingSystemVersionSelect.value
    });
  });

  if (elements.ideCards) {
    elements.ideCards.addEventListener("click", (event) => {
      const nextIdeId = getChoiceCardValue(event);

      if (!nextIdeId) {
        return;
      }

      const ide = getIde(nextIdeId);

      updateConfiguration({
        ideId: nextIdeId,
        ideVersion: ide?.versions[0] || "",
        virtualDevice: ide?.virtualDevices[0] || ""
      });
    });
  }

  elements.ideVersionSelect?.addEventListener("change", () => {
    updateConfiguration({
      ideVersion: elements.ideVersionSelect.value
    });
  });

  elements.virtualDeviceSelect?.addEventListener("change", () => {
    updateConfiguration({
      virtualDevice: elements.virtualDeviceSelect.value
    });
  });

  if (elements.projectTypeCards) {
    elements.projectTypeCards.addEventListener("click", (event) => {
      const nextProjectType = getChoiceCardValue(event);

      if (!nextProjectType) {
        return;
      }

      updateConfiguration({
        projectType: nextProjectType
      });
    });
  }

  if (elements.architectureCards) {
    elements.architectureCards.addEventListener("click", (event) => {
      const nextArchitecture = getChoiceCardValue(event);

      if (!nextArchitecture) {
        return;
      }

      updateConfiguration({
        architecture: nextArchitecture
      });
    });
  }

  if (elements.primaryLanguageCards) {
    elements.primaryLanguageCards.addEventListener("click", (event) => {
      const nextLanguageId = getChoiceCardValue(event);

      if (!nextLanguageId) {
        return;
      }

      const language = getLanguageProfile(nextLanguageId);
      const nextVersion = language?.versions[0] || "";

      updateConfiguration({
        primaryLanguageId: nextLanguageId,
        primaryLanguageVersion: nextVersion
      });
      syncLanguagePreferences(nextLanguageId, nextVersion);
    });
  }

  elements.primaryLanguageVersionSelect?.addEventListener("change", () => {
    updateConfiguration({
      primaryLanguageVersion: elements.primaryLanguageVersionSelect.value
    });
    syncLanguagePreferences(
      getState().configuration.primaryLanguageId,
      elements.primaryLanguageVersionSelect.value
    );
  });

  if (elements.aiProviderCards) {
    elements.aiProviderCards.addEventListener("click", (event) => {
      const nextProviderId = getChoiceCardValue(event);

      if (!nextProviderId) {
        return;
      }

      const provider = getAiProviderOption(nextProviderId);

      updateConfiguration({
        aiProviderId: nextProviderId,
        analysisModel: provider?.analysisModels[0] || "",
        embeddingModel: provider?.embeddingModels[0] || "",
        intelligenceConfirmed: false
      });
    });
  }

  elements.analysisModelSelect?.addEventListener("change", () => {
    updateConfiguration({
      analysisModel: elements.analysisModelSelect.value,
      intelligenceConfirmed: false
    });
  });

  elements.embeddingModelSelect?.addEventListener("change", () => {
    updateConfiguration({
      embeddingModel: elements.embeddingModelSelect.value,
      intelligenceConfirmed: false
    });
  });

  if (elements.vectorDatabaseCards) {
    elements.vectorDatabaseCards.addEventListener("click", (event) => {
      const nextVectorDatabaseId = getChoiceCardValue(event);

      if (!nextVectorDatabaseId) {
        return;
      }

      updateConfiguration({
        vectorDatabaseId: nextVectorDatabaseId,
        intelligenceConfirmed: false
      });
    });
  }

  if (elements.retrievalStrategyCards) {
    elements.retrievalStrategyCards.addEventListener("click", (event) => {
      const nextRetrievalStrategy = getChoiceCardValue(event);

      if (!nextRetrievalStrategy) {
        return;
      }

      updateConfiguration({
        retrievalStrategy: nextRetrievalStrategy,
        intelligenceConfirmed: false
      });
    });
  }

  if (elements.deploymentTargetCards) {
    elements.deploymentTargetCards.addEventListener("click", (event) => {
      const nextDeploymentTarget = getChoiceCardValue(event);

      if (!nextDeploymentTarget) {
        return;
      }

      updateConfiguration({
        deploymentTarget: nextDeploymentTarget
      });
    });
  }

  subscribe(render);
  render(getState());

  return {
    render
  };
}
