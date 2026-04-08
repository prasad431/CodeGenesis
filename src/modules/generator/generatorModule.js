import { renderChoiceCards, getChoiceCardValue } from "../../core/choiceCards.js";
import {
  getLanguageProfile,
  languageProfiles
} from "../../data/languageProfiles.js";
import {
  getState,
  subscribe,
  updateGeneration
} from "../../core/store.js";
import { generateCode } from "./codeGeneratorEngine.js";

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

function renderTextBlock(container, lines) {
  if (!container) {
    return;
  }

  container.innerHTML = lines.map((line) => `<p>${line}</p>`).join("");
}

function renderLanguageSummary(container, profile) {
  if (!container) {
    return;
  }

  container.innerHTML = `
    <strong>${profile?.tagline || "Target language"}</strong>
    <span>${profile?.description || "Choose the language profile used for final code rendering."}</span>
  `;
}

export function mountGeneratorModule() {
  const targetLanguageCards = document.querySelector("#targetLanguageCards");
  const targetLanguageVersionSelect = document.querySelector("#targetLanguageVersionSelect");
  const targetLanguageSummary = document.querySelector("#targetLanguageSummary");
  const pseudoCodeInput = document.querySelector("#pseudoCodeInput");
  const generatedCodeOutput = document.querySelector("#generatedCodeOutput");
  const generationRationale = document.querySelector("#generationRationale");
  const generatorStatus = document.querySelector("#generatorStatus");
  const generatorForm = document.querySelector("#generatorForm");

  if (!targetLanguageCards || !targetLanguageVersionSelect || !targetLanguageSummary) {
    return null;
  }

  function renderSelectors(generationState) {
    const profile = getLanguageProfile(generationState.targetLanguageId);

    renderChoiceCards({
      container: targetLanguageCards,
      options: languageProfiles,
      selectedValue: generationState.targetLanguageId,
      variant: "command",
      getValue: (option) => option.id,
      getTitle: (option) => option.name,
      getMeta: (option) => option.tagline,
      getDescription: (option) => option.description
    });

    populateSelect(
      targetLanguageVersionSelect,
      profile?.versions || [],
      generationState.targetLanguageVersion,
      (option) => option,
      (option) => option
    );

    renderLanguageSummary(targetLanguageSummary, profile);
  }

  function runGenerationCycle() {
    const generationState = getState().generation;
    const pseudoCode = pseudoCodeInput
      ? pseudoCodeInput.value.trim()
      : generationState.pseudoCode.trim();

    if (!pseudoCode) {
      updateGeneration({
        pseudoCode: "",
        generatedCode: "",
        rationale: ["Provide pseudo-code or generate it from the learner module first."],
        warnings: []
      });
      return null;
    }

    const result = generateCode({
      pseudoCode,
      targetLanguageId: generationState.targetLanguageId,
      targetVersion: targetLanguageVersionSelect.value
    });

    if (generatedCodeOutput) {
      generatedCodeOutput.value = result.generatedCode;
    }

    updateGeneration({
      targetLanguageId: generationState.targetLanguageId,
      targetLanguageVersion: targetLanguageVersionSelect.value,
      pseudoCode,
      generatedCode: result.generatedCode,
      rationale: result.rationale,
      warnings: result.warnings
    });

    return result;
  }

  targetLanguageCards.addEventListener("click", (event) => {
    const nextLanguageId = getChoiceCardValue(event);

    if (!nextLanguageId) {
      return;
    }

    const profile = getLanguageProfile(nextLanguageId);

    updateGeneration({
      targetLanguageId: profile.id,
      targetLanguageVersion: profile.versions[0]
    });
  });

  targetLanguageVersionSelect.addEventListener("change", () => {
    updateGeneration({ targetLanguageVersion: targetLanguageVersionSelect.value });
  });

  if (generatorForm) {
    generatorForm.addEventListener("submit", (event) => {
      event.preventDefault();
      runGenerationCycle();
    });
  }

  subscribe(({ generation }) => {
    renderSelectors(generation);

    if (pseudoCodeInput) {
      pseudoCodeInput.value = generation.pseudoCode;
    }

    if (generatedCodeOutput) {
      generatedCodeOutput.value = generation.generatedCode;
    }

    renderTextBlock(generationRationale, generation.rationale);

    const warningText =
      generation.warnings.length > 0
        ? `${generation.warnings.length} parser warning(s): ${generation.warnings.join(" ")}`
        : "Ready to generate code from the normalized pseudo-code workflow.";

    if (generatorStatus) {
      generatorStatus.innerHTML = `<div class="status-callout">${warningText}</div>`;
    }
  });

  const initialState = getState();
  renderSelectors(initialState.generation);

  if (pseudoCodeInput) {
    pseudoCodeInput.value = initialState.generation.pseudoCode;
  }

  runGenerationCycle();

  return {
    runGenerationCycle
  };
}
