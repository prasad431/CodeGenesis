import {
  getLanguageProfile
} from "../data/languageProfiles.js";
import {
  getAiProviderOption,
  getArchitectureOption,
  getDeploymentTargetOption,
  getIde,
  getOperatingSystem,
  getProjectTypeOption,
  getRetrievalStrategyOption,
  getVectorDatabaseOption
} from "../data/systemOptions.js";
import {
  getState,
  subscribe,
  updateGeneration,
  updateLearning
} from "../core/store.js";
import { initializeWorkflowUi } from "../core/workflowUi.js";
import { learnFromCode } from "../modules/learner/learnerEngine.js";
import { generateCode } from "../modules/generator/codeGeneratorEngine.js";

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
        <strong>No workspace files available</strong>
        <span>Return to the source learning page and provide source code to create a dependency map.</span>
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
        <strong>No cross-file relations available</strong>
        <span>Cross-file dependency analysis appears here after a multi-file learning run.</span>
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

function renderTextBlock(container, lines) {
  if (!container) {
    return;
  }

  container.innerHTML = lines.map((line) => `<p>${line}</p>`).join("");
}

function renderCallout(container, title, body) {
  if (!container) {
    return;
  }

  container.innerHTML = `
    <strong>${title}</strong>
    <span>${body}</span>
  `;
}

function renderBadges(container, labels) {
  if (!container) {
    return;
  }

  container.innerHTML = labels
    .filter(Boolean)
    .map((label) => `<div class="chip">${label}</div>`)
    .join("");
}

function renderResultsSummary(snapshot) {
  const configuration = snapshot.configuration;
  const learning = snapshot.learning;
  const generation = snapshot.generation;
  const operatingSystem = getOperatingSystem(configuration.operatingSystemId);
  const ide = getIde(configuration.ideId);
  const projectType = getProjectTypeOption(configuration.projectType);
  const architecture = getArchitectureOption(configuration.architecture);
  const deploymentTarget = getDeploymentTargetOption(configuration.deploymentTarget);
  const aiProvider = getAiProviderOption(configuration.aiProviderId);
  const vectorDatabase = getVectorDatabaseOption(configuration.vectorDatabaseId);
  const retrievalStrategy = getRetrievalStrategyOption(configuration.retrievalStrategy);
  const sourceLanguage = getLanguageProfile(learning.sourceLanguageId);
  const targetLanguage = getLanguageProfile(generation.targetLanguageId);
  const isAdvancedMode = configuration.workflowMode === "advanced";

  renderBadges(document.querySelector("#resultsProfileBadges"), [
    operatingSystem ? `${operatingSystem.name} ${configuration.operatingSystemVersion}` : "",
    ide ? `${ide.name} ${configuration.ideVersion}` : "",
    configuration.virtualDevice,
    sourceLanguage ? `Source: ${sourceLanguage.name}` : "",
    targetLanguage ? `Target: ${targetLanguage.name} ${generation.targetLanguageVersion}` : "",
    isAdvancedMode ? aiProvider?.name || "" : "Managed intelligence defaults",
    isAdvancedMode ? vectorDatabase?.name || "" : "",
    deploymentTarget ? deploymentTarget.value : ""
  ]);

  renderTextBlock(document.querySelector("#resultsNarrative"), [
    `This output set was prepared for ${projectType?.value || configuration.projectType} using ${architecture?.value || configuration.architecture} and a ${deploymentTarget?.value || configuration.deploymentTarget} delivery posture.`,
    isAdvancedMode
      ? `The learning pass used ${sourceLanguage?.name || "the selected source language"} with ${aiProvider?.name || "the configured AI provider"} and ${vectorDatabase?.name || "the configured vector memory"} under ${retrievalStrategy?.value || configuration.retrievalStrategy}.`
      : `The learning pass used ${sourceLanguage?.name || "the selected source language"} with the managed intelligence defaults because the workflow remained in Standard mode.`,
    `Generated code is currently targeted to ${targetLanguage?.name || "the chosen language"} ${generation.targetLanguageVersion}.`
  ]);

  renderCallout(
    document.querySelector("#resultsSourceSummary"),
    sourceLanguage?.tagline || "Source learning profile",
    sourceLanguage?.description ||
      "Return to the source learning page to choose a source language and teach the learner."
  );

  renderCallout(
    document.querySelector("#resultsIntelligenceSummary"),
    isAdvancedMode
      ? `${aiProvider?.name || "Configured AI"} + ${vectorDatabase?.name || "vector memory"}`
      : "Managed intelligence defaults",
    isAdvancedMode
      ? `Semantic understanding is aligned to ${configuration.analysisModel} and ${configuration.embeddingModel}, with ${retrievalStrategy?.value || configuration.retrievalStrategy} guiding code-logic recall.`
      : "Advanced intelligence controls were hidden in Standard mode, so the platform used the managed reasoning and retrieval profile."
  );

  renderCallout(
    document.querySelector("#resultsTargetSummary"),
    targetLanguage?.tagline || "Target language profile",
    targetLanguage?.description ||
      "Return to the source learning page to choose the output runtime."
  );

  const resultsFileCount = document.querySelector("#resultsFileCount");
  const resultsPatternCount = document.querySelector("#resultsPatternCount");
  const resultsWarningCount = document.querySelector("#resultsWarningCount");

  if (resultsFileCount) {
    resultsFileCount.textContent = String(
      learning.workspaceFiles?.length || (learning.pseudoCode ? 1 : 0)
    );
  }

  if (resultsPatternCount) {
    resultsPatternCount.textContent = String(learning.detectedPatterns?.length || 0);
  }

  if (resultsWarningCount) {
    resultsWarningCount.textContent = String(generation.warnings?.length || 0);
  }
}

function syncResults() {
  const snapshot = getState();
  const { learning, generation } = snapshot;
  let pseudoCode = generation.pseudoCode || learning.pseudoCode || "";

  if (learning.sourceCode) {
    const profile = getLanguageProfile(learning.sourceLanguageId);
    const selectedSample =
      profile?.samples.find((sample) => sample.id === learning.sampleId) ||
      profile?.samples[0];
    const learned = learnFromCode({
      languageId: learning.sourceLanguageId,
      sourceCode: learning.sourceCode,
      sampleLabel: selectedSample?.label
    });

    updateLearning({
      sourceLanguageId: learning.sourceLanguageId,
      sourceLanguageVersion: learning.sourceLanguageVersion,
      sampleId: selectedSample?.id || "",
      sourceCode: learning.sourceCode,
      pseudoCode: learned.pseudoCode,
      detectedPatterns: learned.patternLabels,
      syntaxInsights: learned.syntaxInsights,
      notes: learned.notes,
      workspaceFiles: learned.workspaceFiles || [],
      dependencyInsights: learned.dependencyInsights || []
    });

    updateGeneration({
      pseudoCode: learned.pseudoCode
    });

    pseudoCode = learned.pseudoCode;
  }

  if (!pseudoCode) {
    return;
  }

  const generated = generateCode({
    pseudoCode,
    targetLanguageId: generation.targetLanguageId,
    targetVersion: generation.targetLanguageVersion
  });

  updateGeneration({
    targetLanguageId: generation.targetLanguageId,
    targetLanguageVersion: generation.targetLanguageVersion,
    pseudoCode,
    generatedCode: generated.generatedCode,
    rationale: generated.rationale,
    warnings: generated.warnings
  });
}

export function initializeResultsPage() {
  initializeWorkflowUi("results");

  const pseudoCodeOutput = document.querySelector("#pseudoCodeOutput");
  const generatedCodeOutput = document.querySelector("#generatedCodeOutput");
  const syntaxInsights = document.querySelector("#syntaxInsights");
  const workspaceInventory = document.querySelector("#workspaceInventory");
  const dependencyRelations = document.querySelector("#dependencyRelations");
  const patternCatalog = document.querySelector("#patternCatalog");
  const pseudoNotes = document.querySelector("#pseudoNotes");
  const generationRationale = document.querySelector("#generationRationale");
  const generatorStatus = document.querySelector("#generatorStatus");
  const refreshResultsButton = document.querySelector("#refreshResultsButton");
  const resultsPageStatus = document.querySelector("#resultsPageStatus");

  if (!pseudoCodeOutput || !generatedCodeOutput) {
    return;
  }

  if (refreshResultsButton) {
    refreshResultsButton.addEventListener("click", () => {
      syncResults();
      renderCallout(
        resultsPageStatus,
        "Results refreshed",
        "The pseudo-code interpretation and generated output were rebuilt from the stored workspace selections."
      );
    });
  }

  subscribe((snapshot) => {
    const warnings = snapshot.generation.warnings || [];

    renderResultsSummary(snapshot);

    pseudoCodeOutput.value =
      snapshot.learning.pseudoCode || snapshot.generation.pseudoCode || "";
    generatedCodeOutput.value = snapshot.generation.generatedCode || "";

    renderInsights(syntaxInsights, snapshot.learning.syntaxInsights || []);
    renderWorkspaceInventory(workspaceInventory, snapshot.learning.workspaceFiles || []);
    renderDependencyRelations(
      dependencyRelations,
      snapshot.learning.dependencyInsights || []
    );
    renderPatternCatalog(patternCatalog, snapshot.learning.detectedPatterns || []);
    renderNotes(pseudoNotes, snapshot.learning.notes || []);
    renderTextBlock(generationRationale, snapshot.generation.rationale || []);

    const warningText =
      warnings.length > 0
        ? `${warnings.length} parser warning(s): ${warnings.join(" ")}`
        : "Results are aligned to the latest stored workspace selections.";

    generatorStatus.innerHTML = `<div class="status-callout">${warningText}</div>`;
  });

  syncResults();

  renderCallout(
    resultsPageStatus,
    "Results page ready",
    "This screen shows the normalized pseudo-code, dependency logic, and generated output from the latest workspace inputs."
  );
}
