# CodeGenesis Platform

This repository now contains a greenfield MVP for the platform you described:

- A multi-page enterprise UI that separates configuration, intelligence setup, source learning, and results review for better readability
- A GUI-driven configuration module for operating system, IDE, virtual device, project, language, AI provider, embedding model, vector database, and deployment setup
- A pseudo-code learner that uses local vector analysis over language-specific syntax seeds to understand control flow, declarative UI structures, analyze multiple files, and normalize source code into a portable pseudo-code workflow
- A code generator that parses single-file or workspace pseudo-code, infers missing external dependency files when needed, and renders target-language source code across a broader language registry, including shared UI flows for React-style web UI, SwiftUI, Jetpack Compose, and Flutter

## Modules

- `src/modules/configuration`
  - Owns system, IDE, project, deployment, and intelligence-stack selections
- `src/modules/learner`
  - Learns syntax patterns from source samples, analyzes multi-file dependencies, and generates normalized pseudo-code
- `src/modules/generator`
  - Converts pseudo-code into a shared workflow tree or workspace bundle and emits target-language code
- `src/core/store.js`
  - Shared application state between modules
- `src/data`
  - Seed configuration data and language profiles

## Run locally

```bash
npm start
```

The app serves at `http://127.0.0.1:3400`.

## Test it

### Automated smoke test

```bash
npm run smoke-test
```

This checks that:

- the configuration, intelligence, learning, and results HTML files contain the expected multi-page enterprise structure
- the learner converts seeded JavaScript and Go examples into pseudo-code through the vector-based semantic learner
- the learner also normalizes seeded SwiftUI, React, and Flutter-style UI samples into the shared UI-aware pseudo-code format
- the learner preserves multi-file workspace relations when source files are bundled together
- the learner infers missing dependency files and describes the expected functionality they should provide
- the generator converts that pseudo-code into Python, Go, PHP, and cross-framework UI targets without warnings

### Manual UI test

1. Run `npm start`
2. Open `http://127.0.0.1:3400`
3. On the configuration page:
   - click different OS, IDE, project type, architecture, language, and deployment cards
   - confirm the sticky summary updates immediately
   - change version dropdowns and virtual device choices and confirm the summary stays in sync
4. Choose the workflow mode on the configuration page:
   - `Standard` keeps the flow to Configuration -> Source Learning -> Results and uses the managed intelligence defaults
   - `Advanced` reveals the dedicated intelligence page and its expert controls
5. If `Advanced` mode is selected, click `Continue to Intelligence` and confirm the flow routes to `http://127.0.0.1:3400/intelligence.html`
6. On the intelligence page in `Advanced` mode:
   - switch AI provider, analysis model, embedding model, vector database, and retrieval strategy selections
   - confirm the reasoning profile summary updates immediately
   - click `Continue to Source Learning`
7. Confirm the flow routes to `http://127.0.0.1:3400/learning.html`
8. On the source learning page:
   - switch source language cards
   - load a pattern seed
   - click `Analyze input`
   - for multi-file analysis, paste files with markers like `=== file: src/main.js ===`
   - if an imported or expected external file is missing, confirm the learner adds an expected file placeholder and explains its responsibility
9. On the same learning page, in the target delivery setup:
   - switch target language cards
   - choose a version
   - click `Open Results Page`
10. On the results page:
   - confirm pseudo-code is shown separately from the action workspace
   - confirm the workspace inventory and dependency relations panels update
   - confirm the generated code changes to match the selected target language
   - for workspace pseudo-code, confirm the output is returned as multiple generated file sections in dependency-aware order
   - for missing files, confirm the output bundle includes a generated placeholder file with expected-functionality comments and stub functions

## Current scope

This slice now uses a local semantic vector-analysis layer in the learner rather than direct keyword lookup. It gives us:

- A stronger enterprise UI and module boundaries
- A portable pseudo-code intermediate representation
- A local vector-index path for construct recognition across supported languages
- A workspace graph path for multi-file dependency and relation analysis
- A recovery path for missing external files that infers expected responsibilities and emits placeholder target code
- A broader language registry for learner/generator flows
- A first-class AI plus vector-database configuration surface, gated as its own workflow step before source learning

## Language coverage

Seeded profiles and generation targets currently cover:

- JavaScript
- TypeScript
- Python
- Java
- C#
- Go
- Kotlin
- Swift
- Rust
- C++
- Dart
- Scala
- PHP

## Good next steps

- Connect the AI provider and vector database selections to real backend inference and retrieval services
- Expand the pseudo-code grammar to handle classes, APIs, error paths, and data models
- Persist configurations and learned patterns
- Add backend services for real training pipelines and project generation
- Add test coverage around the transformation engines
