import { renderChoiceCards, getChoiceCardValue } from "../../core/choiceCards.js";
import {
  getLanguageProfile,
  languageProfiles
} from "../../data/languageProfiles.js";
import {
  getAiProviderOption,
  getRetrievalStrategyOption,
  getVectorDatabaseOption
} from "../../data/systemOptions.js";
import {
  getState,
  subscribe,
  updateGeneration,
  updateLearning
} from "../../core/store.js";
import { learnFromCode } from "./learnerEngine.js";

function populateSelect(selectElement, options, selectedValue, getValue, getLabel) {
  if (!selectElement) {
    return;
  }

  selectElement.innerHTML = options
    .map((option) => {
      const value = getValue(option);
      const label = getLabel(option);
      const selected = value === selectedValue ? " selected" : "";

      return `<option value="${value}"${selected}>${label}</option>`;
    })
    .join("");
}

function renderInsights(container, insights) {
  if (!container) {
    return;
  }

  container.innerHTML = insights
    .map(
      (insight) => `
        <article class="insight-card">
          <strong>${insight.label}</strong>
          <span>${insight.value}</span>
        </article>
      `
    )
    .join("");
}

function renderPatternCatalog(container, patterns) {
  if (!container) {
    return;
  }

  container.innerHTML = patterns
    .map((pattern) => `<div class="chip">${pattern}</div>`)
    .join("");
}

function renderNotes(container, notes) {
  if (!container) {
    return;
  }

  container.innerHTML = notes
    .map((note) => `<p>${note}</p>`)
    .join("");
}

function renderWorkspaceInventory(container, files) {
  if (!container) {
    return;
  }

  if (!files.length) {
    container.innerHTML = `
      <article class="stack-list__item">
        <strong>No workspace files yet</strong>
        <span>Provide a source sample or a multi-file bundle to map file boundaries.</span>
      </article>
    `;
    return;
  }

  container.innerHTML = files
    .map(
      (file) => `
        <article class="stack-list__item">
          <strong>${file.path}${file.missing ? " (Expected file)" : ""}</strong>
          <span>
            ${file.provides?.length ? `Provides ${file.provides.join(", ")}` : "No exported symbols detected yet."}
            ${file.dependsOn?.length ? ` Depends on ${file.dependsOn.join(", ")}.` : ""}
            ${file.expectedResponsibilities?.length ? ` Expected functionality: ${file.expectedResponsibilities.join(" ")}` : ""}
          </span>
        </article>
      `
    )
    .join("");
}

function renderDependencyRelations(container, relations) {
  if (!container) {
    return;
  }

  if (!relations.length) {
    container.innerHTML = `
      <article class="stack-list__item">
        <strong>No cross-file relations yet</strong>
        <span>Single-file samples will stay local until multiple files are provided.</span>
      </article>
    `;
    return;
  }

  container.innerHTML = relations
    .map(
      (relation) => `
        <article class="stack-list__item">
          <strong>Relation</strong>
          <span>${relation}</span>
        </article>
      `
    )
    .join("");
}

function renderLanguageSummary(container, profile) {
  if (!container) {
    return;
  }

  container.innerHTML = `
    <strong>${profile?.tagline || "Language profile"}</strong>
    <span>${profile?.description || "Choose a source language to unlock syntax-aware pseudo-code learning."}</span>
  `;
}

function renderIntelligenceSummary(container, configuration) {
  if (!container) {
    return;
  }

  if (configuration.workflowMode !== "advanced") {
    container.innerHTML = `
      <strong>Managed intelligence defaults</strong>
      <span>
        Standard mode is active, so source learning is using the default reasoning and retrieval profile.
        Switch to Advanced mode on the configuration page if you want to customize the intelligence stack.
      </span>
    `;
    return;
  }

  const aiProvider = getAiProviderOption(configuration.aiProviderId);
  const vectorDatabase = getVectorDatabaseOption(configuration.vectorDatabaseId);
  const retrievalStrategy = getRetrievalStrategyOption(configuration.retrievalStrategy);

  container.innerHTML = `
    <strong>${aiProvider?.name || "Configured AI"} + ${vectorDatabase?.name || "vector memory"}</strong>
    <span>
      Syntax is normalized through the built-in parser, while semantic code understanding is positioned to use
      <strong>${configuration.analysisModel}</strong> reasoning, <strong>${configuration.embeddingModel}</strong>
      embeddings, and <strong>${retrievalStrategy?.value || configuration.retrievalStrategy}</strong> for code-logic recall.
    </span>
  `;
}

export function mountLearnerModule() {
  const sourceLanguageCards = document.querySelector("#sourceLanguageCards");
  const sourceLanguageVersionSelect = document.querySelector("#sourceLanguageVersionSelect");
  const samplePatternSelect = document.querySelector("#samplePatternSelect");
  const sourceLanguageSummary = document.querySelector("#sourceLanguageSummary");
  const intelligenceAnalysisSummary = document.querySelector("#intelligenceAnalysisSummary");
  const sourceCodeInput = document.querySelector("#sourceCodeInput");
  const pseudoCodeOutput = document.querySelector("#pseudoCodeOutput");
  const syntaxInsights = document.querySelector("#syntaxInsights");
  const workspaceInventory = document.querySelector("#workspaceInventory");
  const dependencyRelations = document.querySelector("#dependencyRelations");
  const patternCatalog = document.querySelector("#patternCatalog");
  const pseudoNotes = document.querySelector("#pseudoNotes");
  const loadSampleButton = document.querySelector("#loadSampleButton");
  const learnerForm = document.querySelector("#learnerForm");

  if (
    !sourceLanguageCards ||
    !sourceLanguageVersionSelect ||
    !samplePatternSelect ||
    !sourceLanguageSummary ||
    !intelligenceAnalysisSummary ||
    !sourceCodeInput
  ) {
    return null;
  }

  function renderLanguageSelectors(learningState) {
    const profile = getLanguageProfile(learningState.sourceLanguageId);

    renderChoiceCards({
      container: sourceLanguageCards,
      options: languageProfiles,
      selectedValue: learningState.sourceLanguageId,
      variant: "profile",
      getValue: (option) => option.id,
      getTitle: (option) => option.name,
      getMeta: (option) => option.tagline,
      getDescription: (option) => option.description
    });

    populateSelect(
      sourceLanguageVersionSelect,
      profile?.versions || [],
      learningState.sourceLanguageVersion,
      (option) => option,
      (option) => option
    );
    populateSelect(
      samplePatternSelect,
      profile?.samples || [],
      learningState.sampleId,
      (option) => option.id,
      (option) => `${option.label} - ${option.description}`
    );

    renderLanguageSummary(sourceLanguageSummary, profile);
  }

  function loadSelectedSample() {
    const learningState = getState().learning;
    const profile = getLanguageProfile(learningState.sourceLanguageId);
    const selectedSample =
      profile?.samples.find((sample) => sample.id === samplePatternSelect.value) ||
      profile?.samples[0];

    if (!selectedSample) {
      return;
    }

    sourceCodeInput.value = selectedSample.code;

    updateLearning({
      sampleId: selectedSample.id,
      sourceCode: selectedSample.code
    });
  }

  function runLearningCycle() {
    const learningState = getState().learning;
    const profile = getLanguageProfile(learningState.sourceLanguageId);
    const selectedSample =
      profile?.samples.find((sample) => sample.id === samplePatternSelect.value) ||
      profile?.samples[0];
    const result = learnFromCode({
      languageId: learningState.sourceLanguageId,
      sourceCode: sourceCodeInput.value,
      sampleLabel: selectedSample?.label
    });

    if (pseudoCodeOutput) {
      pseudoCodeOutput.value = result.pseudoCode;
    }

    updateLearning({
      sourceLanguageId: learningState.sourceLanguageId,
      sourceLanguageVersion: sourceLanguageVersionSelect.value,
      sampleId: selectedSample?.id || "",
      sourceCode: sourceCodeInput.value,
      pseudoCode: result.pseudoCode,
      detectedPatterns: result.patternLabels,
      syntaxInsights: result.syntaxInsights,
      notes: result.notes,
      workspaceFiles: result.workspaceFiles || [],
      dependencyInsights: result.dependencyInsights || []
    });

    updateGeneration({
      pseudoCode: result.pseudoCode
    });

    return result;
  }

  sourceLanguageCards.addEventListener("click", (event) => {
    const nextLanguageId = getChoiceCardValue(event);

    if (!nextLanguageId) {
      return;
    }

    const profile = getLanguageProfile(nextLanguageId);
    const nextSample = profile?.samples[0];

    updateLearning({
      sourceLanguageId: profile.id,
      sourceLanguageVersion: profile.versions[0],
      sampleId: nextSample?.id || "",
      sourceCode: nextSample?.code || ""
    });
  });

  sourceLanguageVersionSelect.addEventListener("change", () => {
    updateLearning({ sourceLanguageVersion: sourceLanguageVersionSelect.value });
  });

  samplePatternSelect.addEventListener("change", () => {
    loadSelectedSample();
  });

  if (loadSampleButton) {
    loadSampleButton.addEventListener("click", () => {
      loadSelectedSample();
    });
  }

  if (learnerForm) {
    learnerForm.addEventListener("submit", (event) => {
      event.preventDefault();
      runLearningCycle();
    });
  }

  subscribe(({ configuration, learning }) => {
    renderLanguageSelectors(learning);
    renderIntelligenceSummary(intelligenceAnalysisSummary, configuration);
    sourceCodeInput.value = learning.sourceCode;

    if (pseudoCodeOutput) {
      pseudoCodeOutput.value = learning.pseudoCode;
    }

    renderInsights(syntaxInsights, learning.syntaxInsights);
    renderWorkspaceInventory(workspaceInventory, learning.workspaceFiles || []);
    renderDependencyRelations(dependencyRelations, learning.dependencyInsights || []);
    renderPatternCatalog(patternCatalog, learning.detectedPatterns);
    renderNotes(pseudoNotes, learning.notes);
  });

  const initialState = getState();
  renderLanguageSelectors(initialState.learning);

  if (!initialState.learning.sourceCode) {
    loadSelectedSample();
  }

  runLearningCycle();

  return {
    runLearningCycle,
    loadSelectedSample
  };
}
