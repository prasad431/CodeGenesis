import { readFile } from "node:fs/promises";
import process from "node:process";
import { fileURLToPath } from "node:url";
import path from "node:path";

import {
  getLanguageProfile,
  languageProfiles
} from "../src/data/languageProfiles.js";
import { learnFromCode } from "../src/modules/learner/learnerEngine.js";
import { generateCode } from "../src/modules/generator/codeGeneratorEngine.js";

const rootDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function readText(relativePath) {
  return readFile(path.join(rootDir, relativePath), "utf8");
}

async function run() {
  const [indexHtml, intelligenceHtml, learningHtml, resultsHtml, appCss, mainJs, serverJs] = await Promise.all([
    readText("index.html"),
    readText("intelligence.html"),
    readText("learning.html"),
    readText("results.html"),
    readText("styles/app.css"),
    readText("src/main.js"),
    readText("server.js")
  ]);

  assert(
    indexHtml.includes("Platform Configuration") &&
      indexHtml.includes('data-page="configuration"') &&
      indexHtml.includes("workflow-strip"),
    "Configuration page is missing the expected multi-page shell."
  );
  assert(
    indexHtml.includes("operatingSystemCards") &&
      indexHtml.includes("workflowModeCards") &&
      indexHtml.includes("primaryLanguageCards") &&
      indexHtml.includes("deploymentTargetCards") &&
      indexHtml.includes("configurationPageStatus") &&
      !indexHtml.includes("aiProviderCards"),
    "Configuration page is missing the expected configuration-only containers."
  );
  assert(
    intelligenceHtml.includes("Intelligence Stack") &&
      intelligenceHtml.includes('data-page="intelligence"') &&
      intelligenceHtml.includes("workflow-strip") &&
      intelligenceHtml.includes("aiProviderCards") &&
      intelligenceHtml.includes("vectorDatabaseCards") &&
      intelligenceHtml.includes("retrievalStrategyCards") &&
      intelligenceHtml.includes("intelligencePageStatus"),
    "Intelligence page is missing the expected AI and vector stack containers."
  );
  assert(
    learningHtml.includes("Source Learning Workspace") &&
      learningHtml.includes('data-page="learning"') &&
      learningHtml.includes("workflow-strip") &&
      learningHtml.includes("sourceLanguageCards") &&
      learningHtml.includes("targetLanguageCards") &&
      learningHtml.includes("./intelligence.html") &&
      learningHtml.includes("learningPageStatus"),
    "Learning page is missing the expected source learning containers."
  );
  assert(
    resultsHtml.includes("Results Review") &&
      resultsHtml.includes('data-page="results"') &&
      resultsHtml.includes("workflow-strip") &&
      resultsHtml.includes("pseudoCodeOutput") &&
      resultsHtml.includes("generatedCodeOutput"),
    "Results page is missing the expected output surfaces."
  );
  assert(
    appCss.includes(".results-board") && appCss.includes(".page-link"),
    "Stylesheet is missing the multi-page flow styles."
  );
  assert(
    mainJs.includes("initializeConfigurationPage") &&
      mainJs.includes("initializeIntelligencePage") &&
      mainJs.includes("initializeLearningPage") &&
      mainJs.includes("initializeResultsPage"),
    "Main entrypoint is missing expected page bootstrapping."
  );
  assert(
    serverJs.includes("server.listen"),
    "Local server entrypoint is missing."
  );
  assert(
    languageProfiles.length >= 13,
    "Language registry is narrower than expected."
  );

  const sourceSample = getLanguageProfile("javascript").samples[0];
  const learned = learnFromCode({
    languageId: "javascript",
    sourceCode: sourceSample.code,
    sampleLabel: sourceSample.label
  });

  assert(
    learned.pseudoCode.includes("DEFINE FUNCTION syncInventory(items)"),
    "Learner did not normalize the JavaScript sample as expected."
  );
  assert(
    learned.patternLabels.length > 0,
    "Learner did not detect any reusable syntax patterns."
  );
  assert(
    learned.notes.some((note) => note.includes("vector analysis")),
    "Learner notes do not describe the vector-analysis path."
  );

  const goStatusSample = getLanguageProfile("go").samples[1];
  const learnedGo = learnFromCode({
    languageId: "go",
    sourceCode: goStatusSample.code,
    sampleLabel: goStatusSample.label
  });

  assert(
    learnedGo.pseudoCode.includes("WHILE status NOT EQUAL TO \"ready\""),
    "Learner did not normalize the Go control-flow sample as expected."
  );

  const generated = generateCode({
    pseudoCode: learned.pseudoCode,
    targetLanguageId: "python",
    targetVersion: "3.12"
  });

  assert(
    generated.generatedCode.includes("def syncInventory(items):"),
    "Generator did not render Python output as expected."
  );
  assert(
    generated.warnings.length === 0,
    "Generator returned warnings for the smoke test scenario."
  );

  const generatedGo = generateCode({
    pseudoCode: learned.pseudoCode,
    targetLanguageId: "go",
    targetVersion: "1.22"
  });

  assert(
    generatedGo.generatedCode.includes("package main") &&
      generatedGo.generatedCode.includes("func syncInventory"),
    "Generator did not render Go output as expected."
  );

  const generatedPhp = generateCode({
    pseudoCode: learned.pseudoCode,
    targetLanguageId: "php",
    targetVersion: "8.3"
  });

  assert(
    generatedPhp.generatedCode.includes("<?php") &&
    generatedPhp.generatedCode.includes("function syncInventory"),
    "Generator did not render PHP output as expected."
  );

  const workspaceSource = `=== file: src/services/inventory.js ===
export function syncInventory(items) {
  if (items.length === 0) {
    console.log("No items found");
    return;
  }

  for (const item of items) {
    console.log(item);
  }
}
=== file: src/main.js ===
import { syncInventory } from "./services/inventory.js";

const items = fetchInventory();
syncInventory(items);`;
  const workspaceLearned = learnFromCode({
    languageId: "javascript",
    sourceCode: workspaceSource,
    sampleLabel: "Inventory Workspace"
  });

  assert(
    workspaceLearned.pseudoCode.includes("START WORKSPACE Inventory Workspace") &&
      workspaceLearned.pseudoCode.includes("FILE src/main.js") &&
      workspaceLearned.dependencyInsights.some((relation) =>
        relation.includes("src/main.js -> src/services/inventory.js")
      ),
    "Learner did not preserve workspace file relations as expected."
  );

  const workspaceGenerated = generateCode({
    pseudoCode: workspaceLearned.pseudoCode,
    targetLanguageId: "typescript",
    targetVersion: "5.5"
  });

  assert(
    workspaceGenerated.generatedCode.includes("// File: src/services/inventory.ts") &&
      workspaceGenerated.generatedCode.includes("// File: src/main.ts"),
    "Generator did not render a workspace bundle as expected."
  );

  const missingWorkspaceSource = `=== file: src/main.js ===
import { fetchInventory } from "./services/inventory.js";
import { syncInventory } from "./services/sync.js";

const items = fetchInventory();
syncInventory(items);
=== file: src/services/sync.js ===
export function syncInventory(items) {
  for (const item of items) {
    console.log(item);
  }
}`;
  const missingWorkspaceLearned = learnFromCode({
    languageId: "javascript",
    sourceCode: missingWorkspaceSource,
    sampleLabel: "Missing Dependency Workspace"
  });

  assert(
    missingWorkspaceLearned.pseudoCode.includes("MISSING FILE") &&
      missingWorkspaceLearned.pseudoCode.includes("EXPECTS Provide fetch inventory data needed by src/main.js.") &&
      missingWorkspaceLearned.workspaceFiles.some((file) => file.missing),
    "Learner did not infer the expected missing dependency file."
  );

  const missingWorkspaceGenerated = generateCode({
    pseudoCode: missingWorkspaceLearned.pseudoCode,
    targetLanguageId: "python",
    targetVersion: "3.12"
  });

  assert(
    missingWorkspaceGenerated.generatedCode.includes("# Generated placeholder: inferred missing dependency file") &&
      missingWorkspaceGenerated.generatedCode.includes("def fetchInventory():"),
    "Generator did not emit the inferred missing dependency placeholder."
  );

  const swiftUiSample = getLanguageProfile("swift").samples.find((entry) => entry.id === "swiftui-dashboard");
  const learnedSwiftUi = learnFromCode({
    languageId: "swift",
    sourceCode: swiftUiSample.code,
    sampleLabel: swiftUiSample.label
  });

  assert(
    learnedSwiftUi.pseudoCode.includes("DEFINE VIEW InventoryView") &&
      learnedSwiftUi.pseudoCode.includes("DECLARE STATE count = 0") &&
      learnedSwiftUi.pseudoCode.includes("BUTTON \"Increment\""),
    "Learner did not normalize SwiftUI view structure as expected."
  );

  const reactUiSample = getLanguageProfile("javascript").samples.find((entry) => entry.id === "react-dashboard");
  const learnedReactUi = learnFromCode({
    languageId: "javascript",
    sourceCode: reactUiSample.code,
    sampleLabel: reactUiSample.label
  });

  assert(
    learnedReactUi.pseudoCode.includes("DEFINE VIEW InventoryDashboard") &&
      learnedReactUi.pseudoCode.includes("RENDER EACH item IN [\"A\", \"B\"]"),
    "Learner did not normalize the React UI sample as expected."
  );

  const generatedSwiftUiToDart = generateCode({
    pseudoCode: learnedSwiftUi.pseudoCode,
    targetLanguageId: "dart",
    targetVersion: "3.4"
  });

  assert(
    generatedSwiftUiToDart.generatedCode.includes("class InventoryView extends StatefulWidget") &&
      generatedSwiftUiToDart.generatedCode.includes("ElevatedButton("),
    "Generator did not render Flutter output from the shared UI pseudo-code as expected."
  );

  const generatedFlutterToTs = generateCode({
    pseudoCode: learnFromCode({
      languageId: "dart",
      sourceCode: getLanguageProfile("dart").samples.find((entry) => entry.id === "flutter-dashboard").code,
      sampleLabel: "Flutter Dashboard View"
    }).pseudoCode,
    targetLanguageId: "typescript",
    targetVersion: "5.5"
  });

  assert(
    generatedFlutterToTs.generatedCode.includes("import React, { useState } from \"react\";") &&
      generatedFlutterToTs.generatedCode.includes("function InventoryView()"),
    "Generator did not render React-style output from a learned Flutter view as expected."
  );

  const composeSample = getLanguageProfile("kotlin").samples.find((entry) => entry.id === "compose-dashboard");
  const learnedCompose = learnFromCode({
    languageId: "kotlin",
    sourceCode: composeSample.code,
    sampleLabel: composeSample.label
  });

  assert(
    learnedCompose.pseudoCode.includes("DEFINE VIEW InventoryScreen") &&
      learnedCompose.pseudoCode.includes("SET count TO count + 1"),
    "Learner did not normalize the Compose UI sample as expected."
  );

  console.log("Smoke test passed.");
  console.log("Verified configuration, intelligence, learning, and results UI structure from local files.");
  console.log("Verified single-file, multi-file, missing-dependency, and cross-framework UI learner/generator paths.");
  console.log("Run `npm start`, open http://127.0.0.1:3400, choose Standard or Advanced mode, then continue through the visible workflow steps.");
}

run().catch((error) => {
  console.error("Smoke test failed.");
  console.error(error.message);
  process.exitCode = 1;
});
