import { getLanguageProfile } from "../../data/languageProfiles.js";

function cleanText(value) {
  return value.trim();
}

function splitList(value) {
  if (!value.trim()) {
    return [];
  }

  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function createProgram(name) {
  return {
    type: "program",
    name,
    body: []
  };
}

function createWorkspace(name) {
  return {
    type: "workspace",
    name,
    files: []
  };
}

function basenameWithoutExtension(path) {
  return path.replace(/\\/g, "/").split("/").pop().replace(/\.[^.]+$/, "");
}

function parseProgramPseudoCode(pseudoCode) {
  const lines = pseudoCode
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const program = createProgram("Generated Workflow");
  const stack = [{ kind: "program", node: program, body: program.body }];
  const warnings = [];

  function currentEntry() {
    return stack[stack.length - 1];
  }

  function closeBlock(expectedKind) {
    if (stack[stack.length - 1]?.kind === expectedKind) {
      stack.pop();
      return;
    }

    warnings.push(`Expected ${expectedKind} closure but found a different block order.`);
  }

  lines.forEach((line) => {
    let match = line.match(/^START PROGRAM\s+(.+)$/i);

    if (match) {
      program.name = cleanText(match[1]);
      return;
    }

    if (/^END PROGRAM$/i.test(line)) {
      return;
    }

    match = line.match(/^DEFINE FUNCTION\s+([A-Za-z_]\w*)\((.*)\)$/i);

    if (match) {
      const node = {
        type: "function",
        name: match[1],
        params: splitList(match[2]),
        body: []
      };

      currentEntry().body.push(node);
      stack.push({ kind: "function", node, body: node.body });
      return;
    }

    match = line.match(/^DEFINE VIEW\s+([A-Za-z_]\w*)$/i);

    if (match) {
      const node = {
        type: "view",
        name: match[1],
        body: []
      };

      currentEntry().body.push(node);
      stack.push({ kind: "view", node, body: node.body });
      return;
    }

    if (/^END FUNCTION$/i.test(line)) {
      closeBlock("function");
      return;
    }

    if (/^END VIEW$/i.test(line)) {
      closeBlock("view");
      return;
    }

    match = line.match(/^IF\s+(.+)\s+THEN$/i);

    if (match) {
      const node = {
        type: "if",
        condition: cleanText(match[1]),
        consequent: [],
        alternate: []
      };

      currentEntry().body.push(node);
      stack.push({ kind: "if", node, body: node.consequent });
      return;
    }

    if (/^ELSE$/i.test(line)) {
      const top = stack[stack.length - 1];

      if (top?.kind === "if") {
        top.body = top.node.alternate;
        return;
      }

      warnings.push("Encountered ELSE without an active IF block.");
      return;
    }

    if (/^END IF$/i.test(line)) {
      closeBlock("if");
      return;
    }

    match = line.match(/^FOR EACH\s+([A-Za-z_]\w*)\s+IN\s+(.+)$/i);

    if (match) {
      const node = {
        type: "forEach",
        iterator: match[1],
        collection: cleanText(match[2]),
        body: []
      };

      currentEntry().body.push(node);
      stack.push({ kind: "forEach", node, body: node.body });
      return;
    }

    if (/^END FOR$/i.test(line)) {
      closeBlock("forEach");
      return;
    }

    match = line.match(/^WHILE\s+(.+)$/i);

    if (match) {
      const node = {
        type: "while",
        condition: cleanText(match[1]),
        body: []
      };

      currentEntry().body.push(node);
      stack.push({ kind: "while", node, body: node.body });
      return;
    }

    if (/^END WHILE$/i.test(line)) {
      closeBlock("while");
      return;
    }

    match = line.match(/^DECLARE STATE\s+([A-Za-z_]\w*)(?:\s*=\s*(.+))?$/i);

    if (match) {
      currentEntry().body.push({
        type: "state",
        name: match[1],
        value: cleanText(match[2] || "NULL")
      });
      return;
    }

    match = line.match(/^DECLARE\s+([A-Za-z_]\w*)(?:\s*=\s*(.+))?$/i);

    if (match) {
      currentEntry().body.push({
        type: "declare",
        name: match[1],
        value: cleanText(match[2] || "NULL")
      });
      return;
    }

    match = line.match(/^OPEN LAYOUT\s+(.+)$/i);

    if (match) {
      const node = {
        type: "layout",
        kind: cleanText(match[1]).toUpperCase(),
        body: []
      };

      currentEntry().body.push(node);
      stack.push({ kind: "layout", node, body: node.body });
      return;
    }

    if (/^END LAYOUT$/i.test(line)) {
      closeBlock("layout");
      return;
    }

    match = line.match(/^(?:SHOW TEXT|TEXT)\s+(.+)$/i);

    if (match) {
      currentEntry().body.push({
        type: "text",
        value: cleanText(match[1])
      });
      return;
    }

    match = line.match(/^BUTTON(?:\s+(.+))?$/i);

    if (match) {
      const node = {
        type: "button",
        label: cleanText(match[1] || ""),
        body: []
      };

      currentEntry().body.push(node);
      stack.push({ kind: "button", node, body: node.body });
      return;
    }

    if (/^END BUTTON$/i.test(line)) {
      closeBlock("button");
      return;
    }

    match = line.match(/^RENDER EACH\s+([A-Za-z_]\w*)\s+IN\s+(.+)$/i);

    if (match) {
      const node = {
        type: "renderEach",
        iterator: match[1],
        collection: cleanText(match[2]),
        body: []
      };

      currentEntry().body.push(node);
      stack.push({ kind: "renderEach", node, body: node.body });
      return;
    }

    if (/^END RENDER$/i.test(line)) {
      closeBlock("renderEach");
      return;
    }

    match = line.match(/^SET\s+([A-Za-z_]\w*)\s+TO\s+(.+)$/i);

    if (match) {
      currentEntry().body.push({
        type: "assign",
        name: match[1],
        value: cleanText(match[2])
      });
      return;
    }

    match = line.match(/^PRINT\s+(.+)$/i);

    if (match) {
      currentEntry().body.push({
        type: "print",
        value: cleanText(match[1])
      });
      return;
    }

    match = line.match(/^RETURN(?:\s+(.+))?$/i);

    if (match) {
      currentEntry().body.push({
        type: "return",
        value: cleanText(match[1] || "")
      });
      return;
    }

    match = line.match(/^CALL\s+(.+)$/i);

    if (match) {
      currentEntry().body.push({
        type: "call",
        expression: cleanText(match[1])
      });
      return;
    }

    warnings.push(`Unrecognized pseudo-code line: ${line}`);
  });

  return {
    program,
    warnings
  };
}

function parseWorkspacePseudoCode(pseudoCode) {
  const lines = pseudoCode
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const workspace = createWorkspace("Generated Workspace");
  const warnings = [];
  let activeFile = null;

  function finalizeActiveFile() {
    if (!activeFile) {
      return;
    }

    const wrappedPseudoCode = [
      `START PROGRAM ${basenameWithoutExtension(activeFile.path) || "Workspace Module"}`,
      ...activeFile.bodyLines,
      "END PROGRAM"
    ].join("\n");
    const parsed = parseProgramPseudoCode(wrappedPseudoCode);

    warnings.push(
      ...parsed.warnings.map((warning) => `${activeFile.path}: ${warning}`)
    );

    workspace.files.push({
      path: activeFile.path,
      dependencies: activeFile.dependencies,
      provides: activeFile.provides,
      missing: activeFile.missing,
      expectedResponsibilities: activeFile.expectedResponsibilities,
      program: parsed.program
    });

    activeFile = null;
  }

  lines.forEach((line) => {
    let match = line.match(/^START WORKSPACE\s+(.+)$/i);

    if (match) {
      workspace.name = cleanText(match[1]);
      return;
    }

    if (/^END WORKSPACE$/i.test(line)) {
      finalizeActiveFile();
      return;
    }

    match = line.match(/^FILE\s+(.+)$/i);

    if (match) {
      finalizeActiveFile();
      activeFile = {
        path: cleanText(match[1]),
        dependencies: [],
        provides: [],
        missing: false,
        expectedResponsibilities: [],
        bodyLines: []
      };
      return;
    }

    if (/^END FILE$/i.test(line)) {
      finalizeActiveFile();
      return;
    }

    if (!activeFile) {
      warnings.push(`Workspace line outside a file block: ${line}`);
      return;
    }

    if (/^MISSING FILE$/i.test(line)) {
      activeFile.missing = true;
      return;
    }

    match = line.match(/^PROVIDES\s+(.+)$/i);

    if (match) {
      activeFile.provides = splitList(match[1]);
      return;
    }

    match = line.match(/^DEPENDS ON\s+(.+)$/i);

    if (match) {
      activeFile.dependencies = splitList(match[1]);
      return;
    }

    match = line.match(/^EXPECTS\s+(.+)$/i);

    if (match) {
      activeFile.expectedResponsibilities.push(cleanText(match[1]));
      return;
    }

    activeFile.bodyLines.push(line);
  });

  finalizeActiveFile();

  return {
    workspace,
    warnings
  };
}

function parsePseudoArtifact(pseudoCode) {
  if (/^\s*START WORKSPACE\b/i.test(pseudoCode)) {
    const { workspace, warnings } = parseWorkspacePseudoCode(pseudoCode);

    return {
      artifact: workspace,
      warnings
    };
  }

  const { program, warnings } = parseProgramPseudoCode(pseudoCode);

  return {
    artifact: program,
    warnings
  };
}

function collectCollectionNames(nodes, collectionNames = new Set()) {
  nodes.forEach((node) => {
    if (node.type === "forEach") {
      collectionNames.add(node.collection);
      collectCollectionNames(node.body, collectionNames);
      return;
    }

    if (node.type === "renderEach") {
      collectionNames.add(node.collection);
      collectCollectionNames(node.body, collectionNames);
      return;
    }

    if (node.type === "if") {
      const emptyMatch = node.condition.match(/^([A-Za-z_][\w.]*)\s+IS(?: NOT)?\s+EMPTY$/i);

      if (emptyMatch) {
        collectionNames.add(emptyMatch[1]);
      }

      collectCollectionNames(node.consequent, collectionNames);
      collectCollectionNames(node.alternate, collectionNames);
      return;
    }

    if (node.type === "while") {
      collectCollectionNames(node.body, collectionNames);
      return;
    }

    if (node.type === "function" || node.type === "view" || node.type === "layout" || node.type === "button") {
      collectCollectionNames(node.body, collectionNames);
    }
  });

  return collectionNames;
}

function detectReturnKind(nodes) {
  for (const node of nodes) {
    if (node.type === "return" && node.value) {
      if (/^(true|false)$/i.test(node.value)) {
        return "boolean";
      }

      if (/^-?\d+$/.test(node.value)) {
        return "number";
      }

      if (/^".*"$/.test(node.value)) {
        return "string";
      }

      return "object";
    }

    if (node.type === "if") {
      const consequentKind = detectReturnKind(node.consequent);
      const alternateKind = detectReturnKind(node.alternate);

      if (consequentKind || alternateKind) {
        return consequentKind || alternateKind;
      }
    }

    if (node.type === "while" || node.type === "forEach" || node.type === "function") {
      const nestedKind = detectReturnKind(node.body);

      if (nestedKind) {
        return nestedKind;
      }
    }
  }

  return "";
}

function containsUiNodes(nodes) {
  return nodes.some((node) => {
    if (["view", "state", "layout", "text", "button", "renderEach"].includes(node.type)) {
      return true;
    }

    if (node.type === "if") {
      return containsUiNodes(node.consequent) || containsUiNodes(node.alternate);
    }

    if (["while", "forEach", "function"].includes(node.type)) {
      return containsUiNodes(node.body);
    }

    return false;
  });
}

function isUiProgram(program) {
  return containsUiNodes(program.body);
}

function isQuotedString(value) {
  return /^"(?:\\.|[^"\\])*"$/.test(value) || /^'(?:\\.|[^'\\])*'$/.test(value);
}

function unquoteString(value) {
  if (!isQuotedString(value)) {
    return value;
  }

  return value.slice(1, -1);
}

function sanitizeIdentifier(value, fallback = "GeneratedView") {
  const cleaned = value.replace(/[^A-Za-z0-9_]+/g, " ").trim();
  const pascal = toPascalCase(cleaned);

  return pascal || fallback;
}

function collectStateNodes(nodes, states = []) {
  nodes.forEach((node) => {
    if (node.type === "state") {
      states.push(node);
      return;
    }

    if (node.type === "if") {
      collectStateNodes(node.consequent, states);
      collectStateNodes(node.alternate, states);
      return;
    }

    if (["while", "forEach", "function", "view", "layout", "button", "renderEach"].includes(node.type)) {
      collectStateNodes(node.body, states);
    }
  });

  return states;
}

function getUiViewNodes(program) {
  const views = program.body.filter((node) => node.type === "view");

  if (views.length > 0) {
    return views;
  }

  return [
    {
      type: "view",
      name: sanitizeIdentifier(program.name),
      body: program.body
    }
  ];
}

function getLayoutTag(kind) {
  switch (kind) {
    case "VERTICAL":
      return {
        tag: "div",
        className: "ui-stack ui-stack--vertical"
      };
    case "HORIZONTAL":
      return {
        tag: "div",
        className: "ui-stack ui-stack--horizontal"
      };
    case "OVERLAY":
      return {
        tag: "div",
        className: "ui-stack ui-stack--overlay"
      };
    case "LIST":
      return {
        tag: "ul",
        className: "ui-list"
      };
    case "FORM":
      return {
        tag: "form",
        className: "ui-form"
      };
    case "NAVIGATION":
      return {
        tag: "section",
        className: "ui-shell ui-shell--navigation"
      };
    case "SCROLL":
      return {
        tag: "section",
        className: "ui-shell ui-shell--scroll"
      };
    case "SURFACE":
    default:
      return {
        tag: "section",
        className: "ui-surface"
      };
  }
}

function resolveButtonLabel(node, fallback = "Action") {
  if (node.label) {
    return node.label;
  }

  const firstText = node.body.find((child) => child.type === "text");

  if (firstText?.value) {
    return firstText.value;
  }

  return JSON.stringify(fallback);
}

function getButtonBodyWithoutLabel(node) {
  let removedFirstText = false;

  return node.body.filter((child) => {
    if (!removedFirstText && !node.label && child.type === "text") {
      removedFirstText = true;
      return false;
    }

    return true;
  });
}

function needsReactStateImport(program) {
  return collectStateNodes(program.body).length > 0;
}

function toReactSetterName(stateName) {
  return `set${sanitizeIdentifier(stateName, "State")}`;
}

function renderReactTextValue(value) {
  if (isQuotedString(value)) {
    return unquoteString(value);
  }

  return `{${translateExpression(value, "javascript")}}`;
}

function renderReactActionNodes(nodes, depth, stateNames = new Set()) {
  const pad = "  ".repeat(depth);

  return nodes.flatMap((node) => {
    switch (node.type) {
      case "declare":
        return [`${pad}let ${node.name} = ${translateExpression(node.value, "javascript")};`];
      case "assign":
        if (stateNames.has(node.name)) {
          return [`${pad}${toReactSetterName(node.name)}(${translateExpression(node.value, "javascript")});`];
        }

        return [`${pad}${node.name} = ${translateExpression(node.value, "javascript")};`];
      case "print":
        return [`${pad}console.log(${translateExpression(node.value, "javascript")});`];
      case "call":
        return [`${pad}${translateExpression(node.expression, "javascript")};`];
      case "return":
        return [`${pad}${node.value ? `return ${translateExpression(node.value, "javascript")};` : "return;"}`];
      case "if": {
        const consequent = renderReactActionNodes(node.consequent, depth + 1, stateNames);
        const alternate = renderReactActionNodes(node.alternate, depth + 1, stateNames);
        const result = [`${pad}if (${translateExpression(node.condition, "javascript")}) {`, ...consequent];

        if (alternate.length > 0) {
          result.push(`${pad}} else {`, ...alternate, `${pad}}`);
        } else {
          result.push(`${pad}}`);
        }

        return result;
      }
      case "forEach":
        return [
          `${pad}for (const ${node.iterator} of ${translateExpression(node.collection, "javascript")}) {`,
          ...renderReactActionNodes(node.body, depth + 1, stateNames),
          `${pad}}`
        ];
      case "while":
        return [
          `${pad}while (${translateExpression(node.condition, "javascript")}) {`,
          ...renderReactActionNodes(node.body, depth + 1, stateNames),
          `${pad}}`
        ];
      default:
        return [];
    }
  });
}

function renderReactUiNodes(nodes, depth, stateNames = new Set()) {
  const pad = "  ".repeat(depth);

  return nodes.flatMap((node) => {
    switch (node.type) {
      case "layout": {
        const { tag, className } = getLayoutTag(node.kind);
        const attributes = className ? ` className="${className}"` : "";

        return [
          `${pad}<${tag}${attributes}>`,
          ...renderReactUiNodes(node.body, depth + 1, stateNames),
          `${pad}</${tag}>`
        ];
      }
      case "text":
        return [`${pad}<p>${renderReactTextValue(node.value)}</p>`];
      case "button": {
        const label = resolveButtonLabel(node);
        const content = isQuotedString(label) ? unquoteString(label) : `{${translateExpression(label, "javascript")}}`;
        const body = getButtonBodyWithoutLabel(node);

        if (body.length === 0) {
          return [`${pad}<button type="button">${content}</button>`];
        }

        return [
          `${pad}<button`,
          `${pad}  type="button"`,
          `${pad}  onClick={() => {`,
          ...renderReactActionNodes(body, depth + 2, stateNames),
          `${pad}  }}`,
          `${pad}>`,
          `${pad}  ${content}`,
          `${pad}</button>`
        ];
      }
      case "renderEach":
        return [
          `${pad}{${translateExpression(node.collection, "javascript")}.map((${node.iterator}) => (`,
          `${pad}  <React.Fragment key={String(${node.iterator})}>`,
          ...renderReactUiNodes(node.body, depth + 2, stateNames),
          `${pad}  </React.Fragment>`,
          `${pad}))}`
        ];
      case "if":
        return [
          `${pad}{${translateExpression(node.condition, "javascript")} ? (`,
          ...renderReactUiNodes(node.consequent, depth + 1, stateNames),
          node.alternate.length > 0 ? `${pad}) : (` : `${pad}) : null}`,
          ...(node.alternate.length > 0
            ? [...renderReactUiNodes(node.alternate, depth + 1, stateNames), `${pad})}`]
            : [])
        ];
      default:
        return [];
    }
  });
}

function renderReactView(view, languageId) {
  const lines = [];
  const states = collectStateNodes(view.body);
  const stateNames = new Set(states.map((state) => state.name));
  const renderableNodes = view.body.filter((node) => node.type !== "state");

  lines.push(`function ${sanitizeIdentifier(view.name)}() {`);

  states.forEach((state) => {
    const value = translateExpression(state.value || "null", languageId);
    lines.push(`  const [${state.name}, ${toReactSetterName(state.name)}] = useState(${value});`);
  });

  if (states.length > 0) {
    lines.push("");
  }

  lines.push("  return (", "    <>");
  lines.push(...renderReactUiNodes(renderableNodes, 3, stateNames));
  lines.push("    </>", "  );", "}");

  return lines;
}

function renderReactUiProgram(program, languageId) {
  const views = getUiViewNodes(program);
  const lines = [];
  const defaultExportName = sanitizeIdentifier(views[0].name);

  if (needsReactStateImport(program)) {
    lines.push("import React, { useState } from \"react\";", "");
  } else {
    lines.push("import React from \"react\";", "");
  }

  views.forEach((view, index) => {
    lines.push(...renderReactView(view, languageId));

    if (index < views.length - 1) {
      lines.push("");
    }
  });

  lines.push("", `export default ${defaultExportName};`);

  return lines.join("\n");
}

function renderSwiftUiTextValue(value) {
  if (isQuotedString(value)) {
    return value;
  }

  return `String(describing: ${translateExpression(value, "swift")})`;
}

function renderSwiftUiActionNodes(nodes, depth) {
  const pad = "    ".repeat(depth);

  return nodes.flatMap((node) => {
    switch (node.type) {
      case "declare":
        return [`${pad}var ${node.name} = ${translateExpression(node.value, "swift")}`];
      case "assign":
        return [`${pad}${node.name} = ${translateExpression(node.value, "swift")}`];
      case "print":
        return [`${pad}print(${translateExpression(node.value, "swift")})`];
      case "call":
        return [`${pad}${translateExpression(node.expression, "swift")}`];
      case "return":
        return [`${pad}${node.value ? `return ${translateExpression(node.value, "swift")}` : "return"}`];
      case "if": {
        const consequent = renderSwiftUiActionNodes(node.consequent, depth + 1);
        const alternate = renderSwiftUiActionNodes(node.alternate, depth + 1);
        const result = [`${pad}if ${translateExpression(node.condition, "swift")} {`, ...consequent];

        if (alternate.length > 0) {
          result.push(`${pad}} else {`, ...alternate, `${pad}}`);
        } else {
          result.push(`${pad}}`);
        }

        return result;
      }
      case "forEach":
        return [
          `${pad}for ${node.iterator} in ${translateExpression(node.collection, "swift")} {`,
          ...renderSwiftUiActionNodes(node.body, depth + 1),
          `${pad}}`
        ];
      case "while":
        return [
          `${pad}while ${translateExpression(node.condition, "swift")} {`,
          ...renderSwiftUiActionNodes(node.body, depth + 1),
          `${pad}}`
        ];
      default:
        return [];
    }
  });
}

function getSwiftLayoutConstructor(kind) {
  switch (kind) {
    case "HORIZONTAL":
      return "HStack";
    case "OVERLAY":
      return "ZStack";
    case "LIST":
      return "List";
    case "FORM":
      return "Form";
    case "NAVIGATION":
      return "NavigationStack";
    case "SCROLL":
      return "ScrollView";
    case "SURFACE":
    case "VERTICAL":
    default:
      return "VStack(alignment: .leading, spacing: 16)";
  }
}

function renderSwiftUiNodes(nodes, depth) {
  const pad = "    ".repeat(depth);

  return nodes.flatMap((node) => {
    switch (node.type) {
      case "layout":
        return [
          `${pad}${getSwiftLayoutConstructor(node.kind)} {`,
          ...renderSwiftUiNodes(node.body, depth + 1),
          `${pad}}`
        ];
      case "text":
        return [`${pad}Text(${renderSwiftUiTextValue(node.value)})`];
      case "button": {
        const label = resolveButtonLabel(node);
        const body = getButtonBodyWithoutLabel(node);
        const renderedLabel = isQuotedString(label) ? label : `"${cleanText(label)}"`;

        return [
          `${pad}Button(${renderedLabel}) {`,
          ...renderSwiftUiActionNodes(body, depth + 1),
          `${pad}}`
        ];
      }
      case "renderEach":
        return [
          `${pad}ForEach(${translateExpression(node.collection, "swift")}, id: \\.self) { ${node.iterator} in`,
          ...renderSwiftUiNodes(node.body, depth + 1),
          `${pad}}`
        ];
      case "if": {
        const consequent = renderSwiftUiNodes(node.consequent, depth + 1);
        const alternate = renderSwiftUiNodes(node.alternate, depth + 1);
        const result = [`${pad}if ${translateExpression(node.condition, "swift")} {`, ...consequent];

        if (alternate.length > 0) {
          result.push(`${pad}} else {`, ...alternate, `${pad}}`);
        } else {
          result.push(`${pad}}`);
        }

        return result;
      }
      default:
        return [];
    }
  });
}

function renderSwiftUiProgram(program) {
  const views = getUiViewNodes(program);
  const lines = ["import SwiftUI", ""];

  views.forEach((view, index) => {
    const states = collectStateNodes(view.body);
    const renderableNodes = view.body.filter((node) => node.type !== "state");

    lines.push(`struct ${sanitizeIdentifier(view.name)}: View {`);

    states.forEach((state) => {
      lines.push(`    @State private var ${state.name} = ${translateExpression(state.value || "nil", "swift")}`);
    });

    if (states.length > 0) {
      lines.push("");
    }

    lines.push("    var body: some View {");
    lines.push(...renderSwiftUiNodes(renderableNodes, 2));
    lines.push("    }", "}");

    if (index < views.length - 1) {
      lines.push("");
    }
  });

  return lines.join("\n");
}

function renderComposeTextValue(value) {
  if (isQuotedString(value)) {
    return value;
  }

  return `${translateExpression(value, "kotlin")}.toString()`;
}

function renderComposeActionNodes(nodes, depth) {
  const pad = "    ".repeat(depth);

  return nodes.flatMap((node) => {
    switch (node.type) {
      case "declare":
        return [`${pad}var ${node.name} = ${translateExpression(node.value, "kotlin")}`];
      case "assign":
        return [`${pad}${node.name} = ${translateExpression(node.value, "kotlin")}`];
      case "print":
        return [`${pad}println(${translateExpression(node.value, "kotlin")})`];
      case "call":
        return [`${pad}${translateExpression(node.expression, "kotlin")}`];
      case "return":
        return [`${pad}${node.value ? `return ${translateExpression(node.value, "kotlin")}` : "return"}`];
      case "if": {
        const consequent = renderComposeActionNodes(node.consequent, depth + 1);
        const alternate = renderComposeActionNodes(node.alternate, depth + 1);
        const result = [`${pad}if (${translateExpression(node.condition, "kotlin")}) {`, ...consequent];

        if (alternate.length > 0) {
          result.push(`${pad}} else {`, ...alternate, `${pad}}`);
        } else {
          result.push(`${pad}}`);
        }

        return result;
      }
      case "forEach":
        return [
          `${pad}for (${node.iterator} in ${translateExpression(node.collection, "kotlin")}) {`,
          ...renderComposeActionNodes(node.body, depth + 1),
          `${pad}}`
        ];
      case "while":
        return [
          `${pad}while (${translateExpression(node.condition, "kotlin")}) {`,
          ...renderComposeActionNodes(node.body, depth + 1),
          `${pad}}`
        ];
      default:
        return [];
    }
  });
}

function getComposeLayoutConstructor(kind) {
  switch (kind) {
    case "HORIZONTAL":
      return "Row";
    case "OVERLAY":
      return "Box";
    case "LIST":
      return "LazyColumn";
    case "SURFACE":
    case "VERTICAL":
    case "FORM":
    case "NAVIGATION":
    case "SCROLL":
    default:
      return "Column";
  }
}

function renderComposeUiNodes(nodes, depth) {
  const pad = "    ".repeat(depth);

  return nodes.flatMap((node) => {
    switch (node.type) {
      case "layout":
        return [
          `${pad}${getComposeLayoutConstructor(node.kind)} {`,
          ...renderComposeUiNodes(node.body, depth + 1),
          `${pad}}`
        ];
      case "text":
        return [`${pad}Text(${isQuotedString(node.value) ? node.value : `text = ${renderComposeTextValue(node.value)}`})`];
      case "button": {
        const label = resolveButtonLabel(node);
        const body = getButtonBodyWithoutLabel(node);
        const buttonLines = [`${pad}Button(onClick = {`];

        buttonLines.push(...renderComposeActionNodes(body, depth + 1));
        buttonLines.push(`${pad}}) {`);
        buttonLines.push(`${pad}    Text(${isQuotedString(label) ? label : `text = ${renderComposeTextValue(label)}`})`);
        buttonLines.push(`${pad}}`);

        return buttonLines;
      }
      case "renderEach":
        if (node.body.some((child) => child.type === "layout" || child.type === "button")) {
          return [
            `${pad}items(${translateExpression(node.collection, "kotlin")}) { ${node.iterator} ->`,
            ...renderComposeUiNodes(node.body, depth + 1),
            `${pad}}`
          ];
        }

        return [
          `${pad}${translateExpression(node.collection, "kotlin")}.forEach { ${node.iterator} ->`,
          ...renderComposeUiNodes(node.body, depth + 1),
          `${pad}}`
        ];
      case "if": {
        const consequent = renderComposeUiNodes(node.consequent, depth + 1);
        const alternate = renderComposeUiNodes(node.alternate, depth + 1);
        const result = [`${pad}if (${translateExpression(node.condition, "kotlin")}) {`, ...consequent];

        if (alternate.length > 0) {
          result.push(`${pad}} else {`, ...alternate, `${pad}}`);
        } else {
          result.push(`${pad}}`);
        }

        return result;
      }
      default:
        return [];
    }
  });
}

function renderComposeProgram(program) {
  const views = getUiViewNodes(program);
  const lines = [
    "import androidx.compose.foundation.layout.*",
    "import androidx.compose.foundation.lazy.LazyColumn",
    "import androidx.compose.foundation.lazy.items",
    "import androidx.compose.material3.*",
    "import androidx.compose.runtime.*",
    ""
  ];

  views.forEach((view, index) => {
    const states = collectStateNodes(view.body);
    const renderableNodes = view.body.filter((node) => node.type !== "state");

    lines.push("@Composable", `fun ${sanitizeIdentifier(view.name)}() {`);

    states.forEach((state) => {
      lines.push(`    var ${state.name} by remember { mutableStateOf(${translateExpression(state.value || "null", "kotlin")}) }`);
    });

    if (states.length > 0) {
      lines.push("");
    }

    lines.push(...renderComposeUiNodes(renderableNodes, 1));
    lines.push("}");

    if (index < views.length - 1) {
      lines.push("");
    }
  });

  return lines.join("\n");
}

function renderFlutterTextValue(value) {
  if (isQuotedString(value)) {
    return value.replace(/"/g, "'");
  }

  return `${translateExpression(value, "dart")}.toString()`;
}

function actionTouchesState(nodes, stateNames) {
  return nodes.some((node) => {
    if (node.type === "assign" && stateNames.has(node.name)) {
      return true;
    }

    if (node.type === "if") {
      return actionTouchesState(node.consequent, stateNames) || actionTouchesState(node.alternate, stateNames);
    }

    if (["while", "forEach"].includes(node.type)) {
      return actionTouchesState(node.body, stateNames);
    }

    return false;
  });
}

function renderFlutterActionNodes(nodes, depth) {
  const pad = "  ".repeat(depth);

  return nodes.flatMap((node) => {
    switch (node.type) {
      case "declare":
        return [`${pad}var ${node.name} = ${translateExpression(node.value, "dart")};`];
      case "assign":
        return [`${pad}${node.name} = ${translateExpression(node.value, "dart")};`];
      case "print":
        return [`${pad}print(${translateExpression(node.value, "dart")});`];
      case "call":
        return [`${pad}${translateExpression(node.expression, "dart")};`];
      case "return":
        return [`${pad}${node.value ? `return ${translateExpression(node.value, "dart")};` : "return;"}`];
      case "if": {
        const consequent = renderFlutterActionNodes(node.consequent, depth + 1);
        const alternate = renderFlutterActionNodes(node.alternate, depth + 1);
        const result = [`${pad}if (${translateExpression(node.condition, "dart")}) {`, ...consequent];

        if (alternate.length > 0) {
          result.push(`${pad}} else {`, ...alternate, `${pad}}`);
        } else {
          result.push(`${pad}}`);
        }

        return result;
      }
      case "forEach":
        return [
          `${pad}for (final ${node.iterator} in ${translateExpression(node.collection, "dart")}) {`,
          ...renderFlutterActionNodes(node.body, depth + 1),
          `${pad}}`
        ];
      case "while":
        return [
          `${pad}while (${translateExpression(node.condition, "dart")}) {`,
          ...renderFlutterActionNodes(node.body, depth + 1),
          `${pad}}`
        ];
      default:
        return [];
    }
  });
}

function appendCommaToLastLine(lines) {
  if (lines.length === 0) {
    return [];
  }

  const result = [...lines];
  result[result.length - 1] = `${result[result.length - 1]},`;
  return result;
}

function renderFlutterLayoutBlock(kind, renderedChildren, depth) {
  const pad = "  ".repeat(depth);

  switch (kind) {
    case "HORIZONTAL":
      return [
        `${pad}Row(`,
        `${pad}  children: [`,
        ...renderedChildren,
        `${pad}  ],`,
        `${pad})`
      ];
    case "OVERLAY":
      return [
        `${pad}Stack(`,
        `${pad}  children: [`,
        ...renderedChildren,
        `${pad}  ],`,
        `${pad})`
      ];
    case "LIST":
      return [
        `${pad}ListView(`,
        `${pad}  shrinkWrap: true,`,
        `${pad}  children: [`,
        ...renderedChildren,
        `${pad}  ],`,
        `${pad})`
      ];
    case "SCROLL":
      return [
        `${pad}SingleChildScrollView(`,
        `${pad}  child: Column(`,
        `${pad}    crossAxisAlignment: CrossAxisAlignment.start,`,
        `${pad}    children: [`,
        ...renderedChildren,
        `${pad}    ],`,
        `${pad}  ),`,
        `${pad})`
      ];
    case "SURFACE":
    case "VERTICAL":
    case "FORM":
    case "NAVIGATION":
    default:
      return [
        `${pad}Column(`,
        `${pad}  crossAxisAlignment: CrossAxisAlignment.start,`,
        `${pad}  children: [`,
        ...renderedChildren,
        `${pad}  ],`,
        `${pad})`
      ];
  }
}

function renderFlutterWidgetChildren(nodes, depth, stateNames = new Set()) {
  return nodes.flatMap((node) => appendCommaToLastLine(renderFlutterUiNode(node, depth, stateNames)));
}

function renderFlutterUiNode(node, depth, stateNames = new Set()) {
  const pad = "  ".repeat(depth);

  switch (node.type) {
    case "layout":
      return renderFlutterLayoutBlock(
        node.kind,
        renderFlutterWidgetChildren(node.body, depth + 2, stateNames),
        depth
      );
    case "text":
      return [`${pad}Text(${renderFlutterTextValue(node.value)})`];
    case "button": {
      const label = resolveButtonLabel(node);
      const body = getButtonBodyWithoutLabel(node);
      const wrapInSetState = actionTouchesState(body, stateNames);
      const buttonLines = [
        `${pad}ElevatedButton(`,
        `${pad}  onPressed: () {`
      ];

      if (wrapInSetState) {
        buttonLines.push(`${pad}    setState(() {`);
        buttonLines.push(...renderFlutterActionNodes(body, depth + 3));
        buttonLines.push(`${pad}    });`);
      } else {
        buttonLines.push(...renderFlutterActionNodes(body, depth + 2));
      }

      buttonLines.push(`${pad}  },`);
      buttonLines.push(`${pad}  child: Text(${renderFlutterTextValue(label)}),`);
      buttonLines.push(`${pad})`);
      return buttonLines;
    }
    case "renderEach":
      return [
        `${pad}for (final ${node.iterator} in ${translateExpression(node.collection, "dart")})`,
        ...renderFlutterLayoutBlock(
          "SURFACE",
          renderFlutterWidgetChildren(node.body, depth + 2, stateNames),
          depth + 1
        )
      ];
    case "if":
      return [
        `${pad}if (${translateExpression(node.condition, "dart")})`,
        ...renderFlutterLayoutBlock(
          "SURFACE",
          renderFlutterWidgetChildren(node.consequent, depth + 2, stateNames),
          depth + 1
        ),
        ...(node.alternate.length > 0
          ? [
              `${pad}else`,
              ...renderFlutterLayoutBlock(
                "SURFACE",
                renderFlutterWidgetChildren(node.alternate, depth + 2, stateNames),
                depth + 1
              )
            ]
          : [])
      ];
    default:
      return [];
  }
}

function inferDartStateType(value) {
  const kind = inferValueKind(value, "dart");

  switch (kind) {
    case "boolean":
      return "bool";
    case "number":
      return "int";
    case "string":
      return "String";
    default:
      return "dynamic";
  }
}

function renderFlutterProgram(program) {
  const view = getUiViewNodes(program)[0];
  const className = sanitizeIdentifier(view.name);
  const stateClassName = `_${className}State`;
  const states = collectStateNodes(view.body);
  const stateNames = new Set(states.map((state) => state.name));
  const renderableNodes = view.body.filter((node) => node.type !== "state");
  const widgetLines = renderFlutterLayoutBlock(
    "SURFACE",
    renderFlutterWidgetChildren(renderableNodes, 5, stateNames),
    4
  );
  const lines = ["import 'package:flutter/material.dart';", ""];

  if (states.length > 0) {
    lines.push(`class ${className} extends StatefulWidget {`);
    lines.push(`  const ${className}({super.key});`, "");
    lines.push("  @override");
    lines.push(`  State<${className}> createState() => ${stateClassName}();`);
    lines.push("}", "");
    lines.push(`class ${stateClassName} extends State<${className}> {`);

    states.forEach((state) => {
      lines.push(`  ${inferDartStateType(state.value)} ${state.name} = ${translateExpression(state.value || "null", "dart")};`);
    });

    if (states.length > 0) {
      lines.push("");
    }

    lines.push("  @override");
    lines.push("  Widget build(BuildContext context) {");
    lines.push("    return Padding(");
    lines.push("      padding: const EdgeInsets.all(24),");
    lines.push("      child:");
    lines.push(...widgetLines);
    lines.push("    );");
    lines.push("  }");
    lines.push("}");
  } else {
    lines.push(`class ${className} extends StatelessWidget {`);
    lines.push(`  const ${className}({super.key});`, "");
    lines.push("  @override");
    lines.push("  Widget build(BuildContext context) {");
    lines.push("    return Padding(");
    lines.push("      padding: const EdgeInsets.all(24),");
    lines.push("      child:");
    lines.push(...widgetLines);
    lines.push("    );");
    lines.push("  }");
    lines.push("}");
  }

  return lines.join("\n");
}

function toPascalCase(value) {
  return value
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join("");
}

function protectStrings(value) {
  const strings = [];
  const protectedValue = value.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, (match) => {
    strings.push(match);
    return `__STRING_${strings.length - 1}__`;
  });

  return { protectedValue, strings };
}

function restoreStrings(value, strings) {
  return value.replace(/__STRING_(\d+)__/g, (_, index) => strings[Number(index)] || "");
}

function applyPhpVariables(value) {
  const reservedWords = new Set(["true", "false", "null", "and", "or"]);
  const { protectedValue, strings } = protectStrings(value);

  const withVariables = protectedValue.replace(/\b([A-Za-z_]\w*)\b/g, (match, identifier, offset, full) => {
    const nextCharacter = full[offset + match.length] || "";
    const previousCharacter = full[offset - 1] || "";

    if (reservedWords.has(identifier.toLowerCase())) {
      return match;
    }

    if (previousCharacter === "$" || previousCharacter === "." || previousCharacter === ":" || previousCharacter === ">") {
      return match;
    }

    if (nextCharacter === "(") {
      return match;
    }

    return `$${identifier}`;
  });

  return restoreStrings(withVariables, strings);
}

const expressionConfigs = {
  javascript: {
    empty: (name) => `${name}.length === 0`,
    notEmpty: (name) => `${name}.length !== 0`,
    tokens: {
      notEquals: "!==",
      equals: "===",
      and: "&&",
      or: "||",
      true: "true",
      false: "false",
      null: "null"
    }
  },
  typescript: {
    empty: (name) => `${name}.length === 0`,
    notEmpty: (name) => `${name}.length !== 0`,
    tokens: {
      notEquals: "!==",
      equals: "===",
      and: "&&",
      or: "||",
      true: "true",
      false: "false",
      null: "null"
    }
  },
  python: {
    empty: (name) => `not ${name}`,
    notEmpty: (name) => name,
    tokens: {
      notEquals: "!=",
      equals: "==",
      and: "and",
      or: "or",
      true: "True",
      false: "False",
      null: "None"
    }
  },
  java: {
    empty: (name) => `${name}.isEmpty()`,
    notEmpty: (name) => `!${name}.isEmpty()`,
    tokens: {
      notEquals: "!=",
      equals: "==",
      and: "&&",
      or: "||",
      true: "true",
      false: "false",
      null: "null"
    }
  },
  csharp: {
    empty: (name) => `${name}.Count == 0`,
    notEmpty: (name) => `${name}.Count > 0`,
    tokens: {
      notEquals: "!=",
      equals: "==",
      and: "&&",
      or: "||",
      true: "true",
      false: "false",
      null: "null"
    }
  },
  go: {
    empty: (name) => `len(${name}) == 0`,
    notEmpty: (name) => `len(${name}) > 0`,
    tokens: {
      notEquals: "!=",
      equals: "==",
      and: "&&",
      or: "||",
      true: "true",
      false: "false",
      null: "nil"
    }
  },
  kotlin: {
    empty: (name) => `${name}.isEmpty()`,
    notEmpty: (name) => `${name}.isNotEmpty()`,
    tokens: {
      notEquals: "!=",
      equals: "==",
      and: "&&",
      or: "||",
      true: "true",
      false: "false",
      null: "null"
    }
  },
  swift: {
    empty: (name) => `${name}.isEmpty`,
    notEmpty: (name) => `!${name}.isEmpty`,
    tokens: {
      notEquals: "!=",
      equals: "==",
      and: "&&",
      or: "||",
      true: "true",
      false: "false",
      null: "nil"
    }
  },
  rust: {
    empty: (name) => `${name}.is_empty()`,
    notEmpty: (name) => `!${name}.is_empty()`,
    tokens: {
      notEquals: "!=",
      equals: "==",
      and: "&&",
      or: "||",
      true: "true",
      false: "false",
      null: "None"
    }
  },
  cpp: {
    empty: (name) => `${name}.empty()`,
    notEmpty: (name) => `!${name}.empty()`,
    tokens: {
      notEquals: "!=",
      equals: "==",
      and: "&&",
      or: "||",
      true: "true",
      false: "false",
      null: "nullptr"
    }
  },
  dart: {
    empty: (name) => `${name}.isEmpty`,
    notEmpty: (name) => `${name}.isNotEmpty`,
    tokens: {
      notEquals: "!=",
      equals: "==",
      and: "&&",
      or: "||",
      true: "true",
      false: "false",
      null: "null"
    }
  },
  scala: {
    empty: (name) => `${name}.isEmpty`,
    notEmpty: (name) => `${name}.nonEmpty`,
    tokens: {
      notEquals: "!=",
      equals: "==",
      and: "&&",
      or: "||",
      true: "true",
      false: "false",
      null: "null"
    }
  },
  php: {
    empty: (name) => `count(${applyPhpVariables(name)}) == 0`,
    notEmpty: (name) => `count(${applyPhpVariables(name)}) > 0`,
    tokens: {
      notEquals: "!=",
      equals: "==",
      and: "&&",
      or: "||",
      true: "true",
      false: "false",
      null: "null"
    },
    transform: applyPhpVariables
  }
};

function translateExpression(expression, languageId) {
  let value = cleanText(expression || "");

  if (!value) {
    return "";
  }

  const config = expressionConfigs[languageId] || expressionConfigs.javascript;

  value = value.replace(
    /\b([A-Za-z_][\w.]*)\s+IS NOT EMPTY\b/gi,
    (_, name) => config.notEmpty(name)
  );
  value = value.replace(
    /\b([A-Za-z_][\w.]*)\s+IS EMPTY\b/gi,
    (_, name) => config.empty(name)
  );

  const replacements = [
    { pattern: /\bNOT EQUAL TO\b/gi, token: config.tokens.notEquals },
    { pattern: /\bEQUALS\b/gi, token: config.tokens.equals },
    { pattern: /\bAND\b/gi, token: config.tokens.and },
    { pattern: /\bOR\b/gi, token: config.tokens.or },
    { pattern: /\bTRUE\b/gi, token: config.tokens.true },
    { pattern: /\bFALSE\b/gi, token: config.tokens.false },
    { pattern: /\bNULL\b/gi, token: config.tokens.null }
  ];

  replacements.forEach(({ pattern, token }) => {
    value = value.replace(pattern, token);
  });

  if (config.transform) {
    value = config.transform(value);
  }

  return value.replace(/\s+/g, " ").trim();
}

function inferValueKind(rawValue, languageId) {
  const value = translateExpression(rawValue, languageId);

  if (value === "[]" || value === "Vec::new()") {
    return "array";
  }

  if (value === "{}") {
    return "object";
  }

  if (/^".*"$/.test(value)) {
    return "string";
  }

  if (/^(true|false|True|False)$/i.test(value)) {
    return "boolean";
  }

  if (/^-?\d+$/.test(value)) {
    return "number";
  }

  if (/^(null|None|nil|nullptr)$/i.test(value)) {
    return "null";
  }

  return "unknown";
}

function inferJavaLocal(name, rawValue) {
  const value = translateExpression(rawValue, "java");
  const kind = inferValueKind(rawValue, "java");

  if (kind === "array") {
    return `List<Object> ${name} = new ArrayList<>();`;
  }

  if (kind === "object") {
    return `Map<String, Object> ${name} = new HashMap<>();`;
  }

  if (kind === "string") {
    return `String ${name} = ${value};`;
  }

  if (kind === "boolean") {
    return `boolean ${name} = ${value};`;
  }

  if (kind === "number") {
    return `int ${name} = ${value};`;
  }

  return `var ${name} = ${value};`;
}

function inferCSharpLocal(name, rawValue) {
  const value = translateExpression(rawValue, "csharp");
  const kind = inferValueKind(rawValue, "csharp");

  if (kind === "array") {
    return `var ${name} = new List<object>();`;
  }

  if (kind === "object") {
    return `var ${name} = new Dictionary<string, object>();`;
  }

  return `var ${name} = ${value};`;
}

function inferGoLocal(name, rawValue) {
  const value = translateExpression(rawValue, "go");
  const kind = inferValueKind(rawValue, "go");

  if (kind === "array") {
    return `${name} := []any{}`;
  }

  if (kind === "object") {
    return `${name} := map[string]any{}`;
  }

  if (kind === "null") {
    return `var ${name} any = nil`;
  }

  return `${name} := ${value}`;
}

function inferRustLocal(name, rawValue) {
  const value = translateExpression(rawValue, "rust");
  const kind = inferValueKind(rawValue, "rust");

  if (kind === "array") {
    return `let mut ${name} = Vec::<String>::new();`;
  }

  if (kind === "object") {
    return `let mut ${name} = std::collections::HashMap::<String, String>::new();`;
  }

  if (kind === "null") {
    return `let mut ${name}: Option<String> = None;`;
  }

  return `let mut ${name} = ${value};`;
}

function inferCppLocal(name, rawValue) {
  const value = translateExpression(rawValue, "cpp");
  const kind = inferValueKind(rawValue, "cpp");

  if (kind === "array") {
    return `auto ${name} = std::vector<std::string>{};`;
  }

  if (kind === "object") {
    return `auto ${name} = std::map<std::string, std::string>{};`;
  }

  return `auto ${name} = ${value};`;
}

function inferLocalDeclaration(languageId, name, rawValue) {
  switch (languageId) {
    case "javascript":
    case "typescript":
      return `let ${name} = ${translateExpression(rawValue, languageId)};`;
    case "python":
      return `${name} = ${translateExpression(rawValue, "python")}`;
    case "java":
      return inferJavaLocal(name, rawValue);
    case "csharp":
      return inferCSharpLocal(name, rawValue);
    case "go":
      return inferGoLocal(name, rawValue);
    case "kotlin":
      return `var ${name} = ${translateExpression(rawValue, "kotlin")}`;
    case "swift":
      return `var ${name} = ${translateExpression(rawValue, "swift")}`;
    case "rust":
      return inferRustLocal(name, rawValue);
    case "cpp":
      return inferCppLocal(name, rawValue);
    case "dart":
      return `var ${name} = ${translateExpression(rawValue, "dart")};`;
    case "scala":
      return `var ${name} = ${translateExpression(rawValue, "scala")}`;
    case "php":
      return `$${name} = ${translateExpression(rawValue, "php")};`;
    default:
      return `${name} = ${translateExpression(rawValue, languageId)}`;
  }
}

function getReturnType(languageId, returnKind) {
  const fallbackKind = returnKind || "void";

  const typeMap = {
    java: {
      boolean: "boolean",
      number: "int",
      string: "String",
      object: "Object",
      void: "void"
    },
    csharp: {
      boolean: "bool",
      number: "int",
      string: "string",
      object: "object",
      void: "void"
    },
    go: {
      boolean: "bool",
      number: "int",
      string: "string",
      object: "any",
      void: ""
    },
    kotlin: {
      boolean: "Boolean",
      number: "Int",
      string: "String",
      object: "Any",
      void: "Unit"
    },
    swift: {
      boolean: "Bool",
      number: "Int",
      string: "String",
      object: "Any",
      void: "Void"
    },
    rust: {
      boolean: "bool",
      number: "i32",
      string: "String",
      object: "String",
      void: ""
    },
    cpp: {
      boolean: "bool",
      number: "int",
      string: "std::string",
      object: "std::string",
      void: "void"
    },
    dart: {
      boolean: "bool",
      number: "int",
      string: "String",
      object: "Object",
      void: "void"
    },
    scala: {
      boolean: "Boolean",
      number: "Int",
      string: "String",
      object: "Any",
      void: "Unit"
    }
  };

  return typeMap[languageId]?.[fallbackKind] ?? "";
}

function formatParam(languageId, param, collectionNames) {
  const isCollection = collectionNames.has(param);

  switch (languageId) {
    case "java":
      return isCollection ? `List<Object> ${param}` : `Object ${param}`;
    case "csharp":
      return isCollection ? `List<object> ${param}` : `object ${param}`;
    case "go":
      return isCollection ? `${param} []any` : `${param} any`;
    case "kotlin":
      return isCollection ? `${param}: List<Any>` : `${param}: Any`;
    case "swift":
      return isCollection ? `${param}: [Any]` : `${param}: Any`;
    case "rust":
      return isCollection ? `${param}: Vec<String>` : `${param}: String`;
    case "cpp":
      return isCollection
        ? `const std::vector<std::string>& ${param}`
        : `std::string ${param}`;
    case "dart":
      return isCollection ? `List<dynamic> ${param}` : `dynamic ${param}`;
    case "scala":
      return isCollection ? `${param}: List[Any]` : `${param}: Any`;
    case "php":
      return `$${param}`;
    default:
      return param;
  }
}

function renderJavaScriptLike(program, languageId, version, options = {}) {
  if (isUiProgram(program)) {
    return renderReactUiProgram(program, languageId);
  }

  const functionNodes = program.body.filter((node) => node.type === "function");
  const workflowNodes = program.body.filter((node) => node.type !== "function");
  const lines = [];
  const useLegacyVariables = version === "ES5";
  const declarationKeyword = useLegacyVariables ? "var" : "let";
  const includeEntryPoint = options.includeEntryPoint !== false;

  function renderNodes(nodes, depth) {
    const pad = "  ".repeat(depth);

    return nodes.flatMap((node) => {
      switch (node.type) {
        case "declare":
          return [`${pad}${declarationKeyword} ${node.name} = ${translateExpression(node.value, languageId)};`];
        case "assign":
          return [`${pad}${node.name} = ${translateExpression(node.value, languageId)};`];
        case "print":
          return [`${pad}console.log(${translateExpression(node.value, languageId)});`];
        case "call":
          return [`${pad}${translateExpression(node.expression, languageId)};`];
        case "return":
          return [`${pad}${node.value ? `return ${translateExpression(node.value, languageId)};` : "return;"}`];
        case "if": {
          const consequent = renderNodes(node.consequent, depth + 1);
          const alternate = renderNodes(node.alternate, depth + 1);
          const result = [`${pad}if (${translateExpression(node.condition, languageId)}) {`, ...consequent];

          if (alternate.length > 0) {
            result.push(`${pad}} else {`, ...alternate, `${pad}}`);
          } else {
            result.push(`${pad}}`);
          }

          return result;
        }
        case "forEach":
          if (useLegacyVariables) {
            return [
              `${pad}for (var index = 0; index < ${translateExpression(node.collection, languageId)}.length; index += 1) {`,
              `${pad}  var ${node.iterator} = ${translateExpression(node.collection, languageId)}[index];`,
              ...renderNodes(node.body, depth + 1),
              `${pad}}`
            ];
          }

          return [
            `${pad}for (const ${node.iterator} of ${translateExpression(node.collection, languageId)}) {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "while":
          return [
            `${pad}while (${translateExpression(node.condition, languageId)}) {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "function":
          return [
            `${pad}function ${node.name}(${node.params.join(", ")}) {`,
            ...(renderNodes(node.body, depth + 1).length > 0
              ? renderNodes(node.body, depth + 1)
              : [`${pad}  // Add implementation steps here.`]),
            `${pad}}`
          ];
        default:
          return [];
      }
    });
  }

  functionNodes.forEach((node, index) => {
    lines.push(...renderNodes([node], 0));

    if (index < functionNodes.length - 1) {
      lines.push("");
    }
  });

  if (functionNodes.length > 0) {
    lines.push("");
  }

  if (includeEntryPoint || workflowNodes.length > 0) {
    if (languageId === "typescript") {
      lines.push("function main(): void {");
    } else {
      lines.push("function main() {");
    }
    lines.push(...(workflowNodes.length > 0 ? renderNodes(workflowNodes, 1) : ["  // Add workflow steps here."]));
    lines.push("}", "", "main();");
  }

  return lines.join("\n");
}

function renderPython(program, options = {}) {
  const functionNodes = program.body.filter((node) => node.type === "function");
  const workflowNodes = program.body.filter((node) => node.type !== "function");
  const lines = [];
  const includeEntryPoint = options.includeEntryPoint !== false;

  function renderNodes(nodes, depth) {
    const pad = "    ".repeat(depth);

    return nodes.flatMap((node) => {
      switch (node.type) {
        case "declare":
        case "assign":
          return [`${pad}${node.name} = ${translateExpression(node.value, "python")}`];
        case "print":
          return [`${pad}print(${translateExpression(node.value, "python")})`];
        case "call":
          return [`${pad}${translateExpression(node.expression, "python")}`];
        case "return":
          return [`${pad}${node.value ? `return ${translateExpression(node.value, "python")}` : "return"}`];
        case "if": {
          const consequent = renderNodes(node.consequent, depth + 1);
          const alternate = renderNodes(node.alternate, depth + 1);
          const result = [`${pad}if ${translateExpression(node.condition, "python")}:`, ...(consequent.length > 0 ? consequent : [`${pad}    pass`])];

          if (alternate.length > 0) {
            result.push(`${pad}else:`, ...alternate);
          }

          return result;
        }
        case "forEach":
          return [
            `${pad}for ${node.iterator} in ${translateExpression(node.collection, "python")}:`,
            ...(renderNodes(node.body, depth + 1).length > 0
              ? renderNodes(node.body, depth + 1)
              : [`${pad}    pass`])
          ];
        case "while":
          return [
            `${pad}while ${translateExpression(node.condition, "python")}:`,
            ...(renderNodes(node.body, depth + 1).length > 0
              ? renderNodes(node.body, depth + 1)
              : [`${pad}    pass`])
          ];
        case "function":
          return [
            `${pad}def ${node.name}(${node.params.join(", ")}):`,
            ...(renderNodes(node.body, depth + 1).length > 0
              ? renderNodes(node.body, depth + 1)
              : [`${pad}    pass`])
          ];
        default:
          return [];
      }
    });
  }

  functionNodes.forEach((node, index) => {
    lines.push(...renderNodes([node], 0));

    if (index < functionNodes.length - 1) {
      lines.push("");
    }
  });

  if (functionNodes.length > 0) {
    lines.push("");
  }

  if (includeEntryPoint || workflowNodes.length > 0) {
    lines.push("def main():");
    lines.push(...(workflowNodes.length > 0 ? renderNodes(workflowNodes, 1) : ["    pass"]));
    lines.push("", "if __name__ == \"__main__\":", "    main()");
  }

  return lines.join("\n");
}

function renderJava(program, options = {}) {
  const functionNodes = program.body.filter((node) => node.type === "function");
  const workflowNodes = program.body.filter((node) => node.type !== "function");
  const collectionNames = collectCollectionNames(program.body);
  const className = `${toPascalCase(program.name)}Generator`;
  const lines = ["import java.util.*;", "", `public class ${className} {`];
  const includeEntryPoint = options.includeEntryPoint !== false;

  function renderNodes(nodes, depth, context) {
    const pad = "    ".repeat(depth);

    return nodes.flatMap((node) => {
      switch (node.type) {
        case "declare":
          return [`${pad}${inferJavaLocal(node.name, node.value)}`];
        case "assign":
          return [`${pad}${node.name} = ${translateExpression(node.value, "java")};`];
        case "print":
          return [`${pad}System.out.println(${translateExpression(node.value, "java")});`];
        case "call":
          return [`${pad}${translateExpression(node.expression, "java")};`];
        case "return":
          return [`${pad}${context === "main" ? "return;" : node.value ? `return ${translateExpression(node.value, "java")};` : "return;"}`];
        case "if": {
          const consequent = renderNodes(node.consequent, depth + 1, context);
          const alternate = renderNodes(node.alternate, depth + 1, context);
          const result = [`${pad}if (${translateExpression(node.condition, "java")}) {`, ...consequent];

          if (alternate.length > 0) {
            result.push(`${pad}} else {`, ...alternate, `${pad}}`);
          } else {
            result.push(`${pad}}`);
          }

          return result;
        }
        case "forEach":
          return [
            `${pad}for (var ${node.iterator} : ${translateExpression(node.collection, "java")}) {`,
            ...renderNodes(node.body, depth + 1, context),
            `${pad}}`
          ];
        case "while":
          return [
            `${pad}while (${translateExpression(node.condition, "java")}) {`,
            ...renderNodes(node.body, depth + 1, context),
            `${pad}}`
          ];
        case "function": {
          const returnType = getReturnType("java", detectReturnKind(node.body));
          const params = node.params.map((param) => formatParam("java", param, collectionNames)).join(", ");

          return [
            `${pad}static ${returnType} ${node.name}(${params}) {`,
            ...(renderNodes(node.body, depth + 1, "function").length > 0
              ? renderNodes(node.body, depth + 1, "function")
              : [`${pad}    // Add implementation steps here.`]),
            `${pad}}`
          ];
        }
        default:
          return [];
      }
    });
  }

  if (includeEntryPoint || workflowNodes.length > 0) {
    lines.push("    public static void main(String[] args) {");
    lines.push(...(workflowNodes.length > 0 ? renderNodes(workflowNodes, 2, "main") : ["        // Add workflow steps here."]));
    lines.push("    }");

    if (functionNodes.length > 0) {
      lines.push("");
    }
  }

  functionNodes.forEach((node, index) => {
    lines.push(...renderNodes([node], 1, "function"));

    if (index < functionNodes.length - 1) {
      lines.push("");
    }
  });

  lines.push("}");

  return lines.join("\n");
}

function renderCSharp(program, options = {}) {
  const functionNodes = program.body.filter((node) => node.type === "function");
  const workflowNodes = program.body.filter((node) => node.type !== "function");
  const collectionNames = collectCollectionNames(program.body);
  const className = `${toPascalCase(program.name)}Generator`;
  const includeEntryPoint = options.includeEntryPoint !== false;
  const lines = [
    "using System;",
    "using System.Collections.Generic;",
    "",
    `public static class ${className}`,
    "{"
  ];

  function renderNodes(nodes, depth, context) {
    const pad = "    ".repeat(depth);

    return nodes.flatMap((node) => {
      switch (node.type) {
        case "declare":
          return [`${pad}${inferCSharpLocal(node.name, node.value)}`];
        case "assign":
          return [`${pad}${node.name} = ${translateExpression(node.value, "csharp")};`];
        case "print":
          return [`${pad}Console.WriteLine(${translateExpression(node.value, "csharp")});`];
        case "call":
          return [`${pad}${translateExpression(node.expression, "csharp")};`];
        case "return":
          return [`${pad}${context === "main" ? "return;" : node.value ? `return ${translateExpression(node.value, "csharp")};` : "return;"}`];
        case "if": {
          const consequent = renderNodes(node.consequent, depth + 1, context);
          const alternate = renderNodes(node.alternate, depth + 1, context);
          const result = [`${pad}if (${translateExpression(node.condition, "csharp")})`, `${pad}{`, ...consequent, `${pad}}`];

          if (alternate.length > 0) {
            result.push(`${pad}else`, `${pad}{`, ...alternate, `${pad}}`);
          }

          return result;
        }
        case "forEach":
          return [
            `${pad}foreach (var ${node.iterator} in ${translateExpression(node.collection, "csharp")})`,
            `${pad}{`,
            ...renderNodes(node.body, depth + 1, context),
            `${pad}}`
          ];
        case "while":
          return [
            `${pad}while (${translateExpression(node.condition, "csharp")})`,
            `${pad}{`,
            ...renderNodes(node.body, depth + 1, context),
            `${pad}}`
          ];
        case "function": {
          const returnType = getReturnType("csharp", detectReturnKind(node.body));
          const params = node.params.map((param) => formatParam("csharp", param, collectionNames)).join(", ");

          return [
            `${pad}public static ${returnType} ${toPascalCase(node.name)}(${params})`,
            `${pad}{`,
            ...(renderNodes(node.body, depth + 1, "function").length > 0
              ? renderNodes(node.body, depth + 1, "function")
              : [`${pad}    // Add implementation steps here.`]),
            `${pad}}`
          ];
        }
        default:
          return [];
      }
    });
  }

  if (includeEntryPoint || workflowNodes.length > 0) {
    lines.push("    public static void Main()");
    lines.push("    {");
    lines.push(...(workflowNodes.length > 0 ? renderNodes(workflowNodes, 2, "main") : ["        // Add workflow steps here."]));
    lines.push("    }");

    if (functionNodes.length > 0) {
      lines.push("");
    }
  }

  functionNodes.forEach((node, index) => {
    lines.push(...renderNodes([node], 1, "function"));

    if (index < functionNodes.length - 1) {
      lines.push("");
    }
  });

  lines.push("}");

  return lines.join("\n");
}

function renderGo(program, options = {}) {
  const functionNodes = program.body.filter((node) => node.type === "function");
  const workflowNodes = program.body.filter((node) => node.type !== "function");
  const collectionNames = collectCollectionNames(program.body);
  const lines = ["package main", "", "import \"fmt\"", ""];
  const includeEntryPoint = options.includeEntryPoint !== false;

  function renderNodes(nodes, depth) {
    const pad = "  ".repeat(depth);

    return nodes.flatMap((node) => {
      switch (node.type) {
        case "declare":
          return [`${pad}${inferGoLocal(node.name, node.value)}`];
        case "assign":
          return [`${pad}${node.name} = ${translateExpression(node.value, "go")}`];
        case "print":
          return [`${pad}fmt.Println(${translateExpression(node.value, "go")})`];
        case "call":
          return [`${pad}${translateExpression(node.expression, "go")}`];
        case "return":
          return [`${pad}${node.value ? `return ${translateExpression(node.value, "go")}` : "return"}`];
        case "if": {
          const consequent = renderNodes(node.consequent, depth + 1);
          const alternate = renderNodes(node.alternate, depth + 1);
          const result = [`${pad}if ${translateExpression(node.condition, "go")} {`, ...consequent];

          if (alternate.length > 0) {
            result.push(`${pad}} else {`, ...alternate, `${pad}}`);
          } else {
            result.push(`${pad}}`);
          }

          return result;
        }
        case "forEach":
          return [
            `${pad}for _, ${node.iterator} := range ${translateExpression(node.collection, "go")} {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "while":
          return [
            `${pad}for ${translateExpression(node.condition, "go")} {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "function": {
          const returnType = getReturnType("go", detectReturnKind(node.body));
          const params = node.params.map((param) => formatParam("go", param, collectionNames)).join(", ");
          const signatureSuffix = returnType ? ` ${returnType}` : "";

          return [
            `${pad}func ${node.name}(${params})${signatureSuffix} {`,
            ...(renderNodes(node.body, depth + 1).length > 0
              ? renderNodes(node.body, depth + 1)
              : [`${pad}  // Add implementation steps here.`]),
            `${pad}}`
          ];
        }
        default:
          return [];
      }
    });
  }

  functionNodes.forEach((node, index) => {
    lines.push(...renderNodes([node], 0));

    if (index < functionNodes.length - 1) {
      lines.push("");
    }
  });

  if (functionNodes.length > 0) {
    lines.push("");
  }

  if (includeEntryPoint || workflowNodes.length > 0) {
    lines.push("func main() {");
    lines.push(...(workflowNodes.length > 0 ? renderNodes(workflowNodes, 1) : ["  // Add workflow steps here."]));
    lines.push("}");
  }

  return lines.join("\n");
}

function renderKotlin(program, options = {}) {
  if (isUiProgram(program)) {
    return renderComposeProgram(program);
  }

  const functionNodes = program.body.filter((node) => node.type === "function");
  const workflowNodes = program.body.filter((node) => node.type !== "function");
  const collectionNames = collectCollectionNames(program.body);
  const lines = [];
  const includeEntryPoint = options.includeEntryPoint !== false;

  function renderNodes(nodes, depth) {
    const pad = "    ".repeat(depth);

    return nodes.flatMap((node) => {
      switch (node.type) {
        case "declare":
          return [`${pad}${inferLocalDeclaration("kotlin", node.name, node.value)}`];
        case "assign":
          return [`${pad}${node.name} = ${translateExpression(node.value, "kotlin")}`];
        case "print":
          return [`${pad}println(${translateExpression(node.value, "kotlin")})`];
        case "call":
          return [`${pad}${translateExpression(node.expression, "kotlin")}`];
        case "return":
          return [`${pad}${node.value ? `return ${translateExpression(node.value, "kotlin")}` : "return"}`];
        case "if": {
          const consequent = renderNodes(node.consequent, depth + 1);
          const alternate = renderNodes(node.alternate, depth + 1);
          const result = [`${pad}if (${translateExpression(node.condition, "kotlin")}) {`, ...consequent];

          if (alternate.length > 0) {
            result.push(`${pad}} else {`, ...alternate, `${pad}}`);
          } else {
            result.push(`${pad}}`);
          }

          return result;
        }
        case "forEach":
          return [
            `${pad}for (${node.iterator} in ${translateExpression(node.collection, "kotlin")}) {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "while":
          return [
            `${pad}while (${translateExpression(node.condition, "kotlin")}) {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "function": {
          const returnType = getReturnType("kotlin", detectReturnKind(node.body));
          const params = node.params.map((param) => formatParam("kotlin", param, collectionNames)).join(", ");

          return [
            `${pad}fun ${node.name}(${params})${returnType === "Unit" ? "" : `: ${returnType}`} {`,
            ...(renderNodes(node.body, depth + 1).length > 0
              ? renderNodes(node.body, depth + 1)
              : [`${pad}    // Add implementation steps here.`]),
            `${pad}}`
          ];
        }
        default:
          return [];
      }
    });
  }

  functionNodes.forEach((node, index) => {
    lines.push(...renderNodes([node], 0));

    if (index < functionNodes.length - 1) {
      lines.push("");
    }
  });

  if (functionNodes.length > 0) {
    lines.push("");
  }

  if (includeEntryPoint || workflowNodes.length > 0) {
    lines.push("fun main() {");
    lines.push(...(workflowNodes.length > 0 ? renderNodes(workflowNodes, 1) : ["    // Add workflow steps here."]));
    lines.push("}");
  }

  return lines.join("\n");
}

function renderSwift(program, options = {}) {
  if (isUiProgram(program)) {
    return renderSwiftUiProgram(program);
  }

  const functionNodes = program.body.filter((node) => node.type === "function");
  const workflowNodes = program.body.filter((node) => node.type !== "function");
  const collectionNames = collectCollectionNames(program.body);
  const lines = ["import Foundation", ""];
  const includeEntryPoint = options.includeEntryPoint !== false;

  function renderNodes(nodes, depth) {
    const pad = "    ".repeat(depth);

    return nodes.flatMap((node) => {
      switch (node.type) {
        case "declare":
          return [`${pad}${inferLocalDeclaration("swift", node.name, node.value)}`];
        case "assign":
          return [`${pad}${node.name} = ${translateExpression(node.value, "swift")}`];
        case "print":
          return [`${pad}print(${translateExpression(node.value, "swift")})`];
        case "call":
          return [`${pad}${translateExpression(node.expression, "swift")}`];
        case "return":
          return [`${pad}${node.value ? `return ${translateExpression(node.value, "swift")}` : "return"}`];
        case "if": {
          const consequent = renderNodes(node.consequent, depth + 1);
          const alternate = renderNodes(node.alternate, depth + 1);
          const result = [`${pad}if ${translateExpression(node.condition, "swift")} {`, ...consequent];

          if (alternate.length > 0) {
            result.push(`${pad}} else {`, ...alternate, `${pad}}`);
          } else {
            result.push(`${pad}}`);
          }

          return result;
        }
        case "forEach":
          return [
            `${pad}for ${node.iterator} in ${translateExpression(node.collection, "swift")} {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "while":
          return [
            `${pad}while ${translateExpression(node.condition, "swift")} {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "function": {
          const returnType = getReturnType("swift", detectReturnKind(node.body));
          const params = node.params.map((param) => formatParam("swift", param, collectionNames)).join(", ");

          return [
            `${pad}func ${node.name}(${params})${returnType === "Void" ? "" : ` -> ${returnType}`} {`,
            ...(renderNodes(node.body, depth + 1).length > 0
              ? renderNodes(node.body, depth + 1)
              : [`${pad}    // Add implementation steps here.`]),
            `${pad}}`
          ];
        }
        default:
          return [];
      }
    });
  }

  functionNodes.forEach((node, index) => {
    lines.push(...renderNodes([node], 0));

    if (index < functionNodes.length - 1) {
      lines.push("");
    }
  });

  if (functionNodes.length > 0) {
    lines.push("");
  }

  if (includeEntryPoint || workflowNodes.length > 0) {
    lines.push("func main() {");
    lines.push(...(workflowNodes.length > 0 ? renderNodes(workflowNodes, 1) : ["    // Add workflow steps here."]));
    lines.push("}", "", "main()");
  }

  return lines.join("\n");
}

function renderRust(program, options = {}) {
  const functionNodes = program.body.filter((node) => node.type === "function");
  const workflowNodes = program.body.filter((node) => node.type !== "function");
  const collectionNames = collectCollectionNames(program.body);
  const lines = [];
  const includeEntryPoint = options.includeEntryPoint !== false;
  const needsHashMap = program.body.some(
    (node) => node.type === "declare" && inferValueKind(node.value, "rust") === "object"
  );

  if (needsHashMap) {
    lines.push("use std::collections::HashMap;", "");
  }

  function renderNodes(nodes, depth) {
    const pad = "    ".repeat(depth);

    return nodes.flatMap((node) => {
      switch (node.type) {
        case "declare":
          return [`${pad}${inferRustLocal(node.name, node.value)}`];
        case "assign":
          return [`${pad}${node.name} = ${translateExpression(node.value, "rust")};`];
        case "print":
          return [`${pad}println!(\"{}\", ${translateExpression(node.value, "rust")});`];
        case "call":
          return [`${pad}${translateExpression(node.expression, "rust")};`];
        case "return":
          return [`${pad}${node.value ? `return ${translateExpression(node.value, "rust")};` : "return;"}`];
        case "if": {
          const consequent = renderNodes(node.consequent, depth + 1);
          const alternate = renderNodes(node.alternate, depth + 1);
          const result = [`${pad}if ${translateExpression(node.condition, "rust")} {`, ...consequent];

          if (alternate.length > 0) {
            result.push(`${pad}} else {`, ...alternate, `${pad}}`);
          } else {
            result.push(`${pad}}`);
          }

          return result;
        }
        case "forEach":
          return [
            `${pad}for ${node.iterator} in ${translateExpression(node.collection, "rust")} {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "while":
          return [
            `${pad}while ${translateExpression(node.condition, "rust")} {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "function": {
          const returnType = getReturnType("rust", detectReturnKind(node.body));
          const params = node.params.map((param) => formatParam("rust", param, collectionNames)).join(", ");
          const signatureSuffix = returnType ? ` -> ${returnType}` : "";

          return [
            `${pad}fn ${node.name}(${params})${signatureSuffix} {`,
            ...(renderNodes(node.body, depth + 1).length > 0
              ? renderNodes(node.body, depth + 1)
              : [`${pad}    // Add implementation steps here.`]),
            `${pad}}`
          ];
        }
        default:
          return [];
      }
    });
  }

  functionNodes.forEach((node, index) => {
    lines.push(...renderNodes([node], 0));

    if (index < functionNodes.length - 1) {
      lines.push("");
    }
  });

  if (functionNodes.length > 0) {
    lines.push("");
  }

  if (includeEntryPoint || workflowNodes.length > 0) {
    lines.push("fn main() {");
    lines.push(...(workflowNodes.length > 0 ? renderNodes(workflowNodes, 1) : ["    // Add workflow steps here."]));
    lines.push("}");
  }

  return lines.join("\n");
}

function renderCpp(program, options = {}) {
  const functionNodes = program.body.filter((node) => node.type === "function");
  const workflowNodes = program.body.filter((node) => node.type !== "function");
  const collectionNames = collectCollectionNames(program.body);
  const includeEntryPoint = options.includeEntryPoint !== false;
  const lines = [
    "#include <iostream>",
    "#include <map>",
    "#include <string>",
    "#include <vector>",
    "",
    "using namespace std;",
    ""
  ];

  function renderNodes(nodes, depth) {
    const pad = "    ".repeat(depth);

    return nodes.flatMap((node) => {
      switch (node.type) {
        case "declare":
          return [`${pad}${inferCppLocal(node.name, node.value)}`];
        case "assign":
          return [`${pad}${node.name} = ${translateExpression(node.value, "cpp")};`];
        case "print":
          return [`${pad}std::cout << ${translateExpression(node.value, "cpp")} << std::endl;`];
        case "call":
          return [`${pad}${translateExpression(node.expression, "cpp")};`];
        case "return":
          return [`${pad}${node.value ? `return ${translateExpression(node.value, "cpp")};` : "return;"}`];
        case "if": {
          const consequent = renderNodes(node.consequent, depth + 1);
          const alternate = renderNodes(node.alternate, depth + 1);
          const result = [`${pad}if (${translateExpression(node.condition, "cpp")}) {`, ...consequent];

          if (alternate.length > 0) {
            result.push(`${pad}} else {`, ...alternate, `${pad}}`);
          } else {
            result.push(`${pad}}`);
          }

          return result;
        }
        case "forEach":
          return [
            `${pad}for (const auto& ${node.iterator} : ${translateExpression(node.collection, "cpp")}) {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "while":
          return [
            `${pad}while (${translateExpression(node.condition, "cpp")}) {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "function": {
          const returnType = getReturnType("cpp", detectReturnKind(node.body));
          const params = node.params.map((param) => formatParam("cpp", param, collectionNames)).join(", ");

          return [
            `${pad}${returnType} ${node.name}(${params}) {`,
            ...(renderNodes(node.body, depth + 1).length > 0
              ? renderNodes(node.body, depth + 1)
              : [`${pad}    // Add implementation steps here.`]),
            `${pad}}`
          ];
        }
        default:
          return [];
      }
    });
  }

  functionNodes.forEach((node, index) => {
    lines.push(...renderNodes([node], 0));

    if (index < functionNodes.length - 1) {
      lines.push("");
    }
  });

  if (functionNodes.length > 0) {
    lines.push("");
  }

  if (includeEntryPoint || workflowNodes.length > 0) {
    lines.push("int main() {");
    lines.push(...(workflowNodes.length > 0 ? renderNodes(workflowNodes, 1) : ["    // Add workflow steps here."]));
    lines.push("    return 0;", "}");
  }

  return lines.join("\n");
}

function renderDart(program, options = {}) {
  if (isUiProgram(program)) {
    return renderFlutterProgram(program);
  }

  const functionNodes = program.body.filter((node) => node.type === "function");
  const workflowNodes = program.body.filter((node) => node.type !== "function");
  const collectionNames = collectCollectionNames(program.body);
  const lines = [];
  const includeEntryPoint = options.includeEntryPoint !== false;

  function renderNodes(nodes, depth) {
    const pad = "  ".repeat(depth);

    return nodes.flatMap((node) => {
      switch (node.type) {
        case "declare":
          return [`${pad}${inferLocalDeclaration("dart", node.name, node.value)}`];
        case "assign":
          return [`${pad}${node.name} = ${translateExpression(node.value, "dart")};`];
        case "print":
          return [`${pad}print(${translateExpression(node.value, "dart")});`];
        case "call":
          return [`${pad}${translateExpression(node.expression, "dart")};`];
        case "return":
          return [`${pad}${node.value ? `return ${translateExpression(node.value, "dart")};` : "return;"}`];
        case "if": {
          const consequent = renderNodes(node.consequent, depth + 1);
          const alternate = renderNodes(node.alternate, depth + 1);
          const result = [`${pad}if (${translateExpression(node.condition, "dart")}) {`, ...consequent];

          if (alternate.length > 0) {
            result.push(`${pad}} else {`, ...alternate, `${pad}}`);
          } else {
            result.push(`${pad}}`);
          }

          return result;
        }
        case "forEach":
          return [
            `${pad}for (final ${node.iterator} in ${translateExpression(node.collection, "dart")}) {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "while":
          return [
            `${pad}while (${translateExpression(node.condition, "dart")}) {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "function": {
          const returnType = getReturnType("dart", detectReturnKind(node.body));
          const params = node.params.map((param) => formatParam("dart", param, collectionNames)).join(", ");

          return [
            `${pad}${returnType} ${node.name}(${params}) {`,
            ...(renderNodes(node.body, depth + 1).length > 0
              ? renderNodes(node.body, depth + 1)
              : [`${pad}  // Add implementation steps here.`]),
            `${pad}}`
          ];
        }
        default:
          return [];
      }
    });
  }

  functionNodes.forEach((node, index) => {
    lines.push(...renderNodes([node], 0));

    if (index < functionNodes.length - 1) {
      lines.push("");
    }
  });

  if (functionNodes.length > 0) {
    lines.push("");
  }

  if (includeEntryPoint || workflowNodes.length > 0) {
    lines.push("void main() {");
    lines.push(...(workflowNodes.length > 0 ? renderNodes(workflowNodes, 1) : ["  // Add workflow steps here."]));
    lines.push("}");
  }

  return lines.join("\n");
}

function renderScala(program, options = {}) {
  const functionNodes = program.body.filter((node) => node.type === "function");
  const workflowNodes = program.body.filter((node) => node.type !== "function");
  const collectionNames = collectCollectionNames(program.body);
  const objectName = `${toPascalCase(program.name)}Generator`;
  const lines = [`object ${objectName} {`];
  const includeEntryPoint = options.includeEntryPoint !== false;

  function renderNodes(nodes, depth) {
    const pad = "  ".repeat(depth);

    return nodes.flatMap((node) => {
      switch (node.type) {
        case "declare":
          return [`${pad}${inferLocalDeclaration("scala", node.name, node.value)}`];
        case "assign":
          return [`${pad}${node.name} = ${translateExpression(node.value, "scala")}`];
        case "print":
          return [`${pad}println(${translateExpression(node.value, "scala")})`];
        case "call":
          return [`${pad}${translateExpression(node.expression, "scala")}`];
        case "return":
          return [`${pad}${node.value ? `return ${translateExpression(node.value, "scala")}` : "return"}`];
        case "if": {
          const consequent = renderNodes(node.consequent, depth + 1);
          const alternate = renderNodes(node.alternate, depth + 1);
          const result = [`${pad}if (${translateExpression(node.condition, "scala")}) {`, ...consequent];

          if (alternate.length > 0) {
            result.push(`${pad}} else {`, ...alternate, `${pad}}`);
          } else {
            result.push(`${pad}}`);
          }

          return result;
        }
        case "forEach":
          return [
            `${pad}for (${node.iterator} <- ${translateExpression(node.collection, "scala")}) {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "while":
          return [
            `${pad}while (${translateExpression(node.condition, "scala")}) {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "function": {
          const returnType = getReturnType("scala", detectReturnKind(node.body));
          const params = node.params.map((param) => formatParam("scala", param, collectionNames)).join(", ");

          return [
            `${pad}def ${node.name}(${params}): ${returnType} = {`,
            ...(renderNodes(node.body, depth + 1).length > 0
              ? renderNodes(node.body, depth + 1)
              : [`${pad}  // Add implementation steps here.`]),
            `${pad}}`
          ];
        }
        default:
          return [];
      }
    });
  }

  if (includeEntryPoint || workflowNodes.length > 0) {
    lines.push("  def main(args: Array[String]): Unit = {");
    lines.push(...(workflowNodes.length > 0 ? renderNodes(workflowNodes, 2) : ["    // Add workflow steps here."]));
    lines.push("  }");

    if (functionNodes.length > 0) {
      lines.push("");
    }
  }

  functionNodes.forEach((node, index) => {
    lines.push(...renderNodes([node], 1));

    if (index < functionNodes.length - 1) {
      lines.push("");
    }
  });

  lines.push("}");

  return lines.join("\n");
}

function renderPhp(program, options = {}) {
  const functionNodes = program.body.filter((node) => node.type === "function");
  const workflowNodes = program.body.filter((node) => node.type !== "function");
  const collectionNames = collectCollectionNames(program.body);
  const lines = ["<?php"];
  const includeEntryPoint = options.includeEntryPoint !== false;

  function renderNodes(nodes, depth) {
    const pad = "    ".repeat(depth);

    return nodes.flatMap((node) => {
      switch (node.type) {
        case "declare":
          return [`${pad}${inferLocalDeclaration("php", node.name, node.value)}`];
        case "assign":
          return [`${pad}$${node.name} = ${translateExpression(node.value, "php")};`];
        case "print":
          return [`${pad}echo ${translateExpression(node.value, "php")}, PHP_EOL;`];
        case "call":
          return [`${pad}${translateExpression(node.expression, "php")};`];
        case "return":
          return [`${pad}${node.value ? `return ${translateExpression(node.value, "php")};` : "return;"}`];
        case "if": {
          const consequent = renderNodes(node.consequent, depth + 1);
          const alternate = renderNodes(node.alternate, depth + 1);
          const result = [`${pad}if (${translateExpression(node.condition, "php")}) {`, ...consequent];

          if (alternate.length > 0) {
            result.push(`${pad}} else {`, ...alternate, `${pad}}`);
          } else {
            result.push(`${pad}}`);
          }

          return result;
        }
        case "forEach":
          return [
            `${pad}foreach (${translateExpression(node.collection, "php")} as $${node.iterator}) {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "while":
          return [
            `${pad}while (${translateExpression(node.condition, "php")}) {`,
            ...renderNodes(node.body, depth + 1),
            `${pad}}`
          ];
        case "function": {
          const params = node.params.map((param) => formatParam("php", param, collectionNames)).join(", ");

          return [
            `${pad}function ${node.name}(${params}) {`,
            ...(renderNodes(node.body, depth + 1).length > 0
              ? renderNodes(node.body, depth + 1)
              : [`${pad}    // Add implementation steps here.`]),
            `${pad}}`
          ];
        }
        default:
          return [];
      }
    });
  }

  if (functionNodes.length > 0) {
    lines.push("");
  }

  functionNodes.forEach((node, index) => {
    lines.push(...renderNodes([node], 0));

    if (index < functionNodes.length - 1) {
      lines.push("");
    }
  });

  if (includeEntryPoint || workflowNodes.length > 0) {
    lines.push("", ...renderNodes(workflowNodes, 0));
  }

  return lines.join("\n");
}

function getTargetFileExtension(languageId) {
  const map = {
    javascript: "js",
    typescript: "ts",
    python: "py",
    java: "java",
    csharp: "cs",
    go: "go",
    kotlin: "kt",
    swift: "swift",
    rust: "rs",
    cpp: "cpp",
    dart: "dart",
    scala: "scala",
    php: "php"
  };

  return map[languageId] || "txt";
}

function replaceExtension(path, languageId) {
  const extension = getTargetFileExtension(languageId);

  if (!path.includes(".")) {
    return `${path}.${extension}`;
  }

  return path.replace(/\.[^.]+$/, `.${extension}`);
}

function getCommentPrefix(languageId) {
  return languageId === "python" ? "#" : "//";
}

function injectFileMetadata(generatedCode, languageId, file) {
  const commentPrefix = getCommentPrefix(languageId);
  const targetPath = replaceExtension(file.path, languageId);
  const metadataLines = [
    `${commentPrefix} File: ${targetPath}`,
    ...(file.missing
      ? [`${commentPrefix} Generated placeholder: inferred missing dependency file`]
      : []),
    ...(file.dependencies?.length
      ? [`${commentPrefix} Depends on: ${file.dependencies.map((dependency) => replaceExtension(dependency, languageId)).join(", ")}`]
      : []),
    ...(file.provides?.length
      ? [`${commentPrefix} Provides: ${file.provides.join(", ")}`]
      : []),
    ...(file.expectedResponsibilities?.length
      ? file.expectedResponsibilities.map(
          (expectation) => `${commentPrefix} Expected functionality: ${expectation}`
        )
      : [])
  ];
  const metadataBlock = metadataLines.join("\n");

  if (languageId === "php" && generatedCode.startsWith("<?php")) {
    return `<?php\n${metadataBlock}\n\n${generatedCode.slice(5).trimStart()}`;
  }

  return `${metadataBlock}\n${generatedCode}`;
}

function topologicallyOrderFiles(files) {
  const fileMap = new Map(files.map((file) => [file.path, file]));
  const incoming = new Map(files.map((file) => [file.path, 0]));
  const outgoing = new Map(files.map((file) => [file.path, []]));

  files.forEach((file) => {
    (file.dependencies || []).forEach((dependency) => {
      if (!fileMap.has(dependency)) {
        return;
      }

      incoming.set(file.path, (incoming.get(file.path) || 0) + 1);
      outgoing.get(dependency).push(file.path);
    });
  });

  const queue = files.filter((file) => (incoming.get(file.path) || 0) === 0).map((file) => file.path);
  const ordered = [];

  while (queue.length > 0) {
    const currentPath = queue.shift();
    const currentFile = fileMap.get(currentPath);

    if (!currentFile) {
      continue;
    }

    ordered.push(currentFile);

    outgoing.get(currentPath).forEach((nextPath) => {
      incoming.set(nextPath, (incoming.get(nextPath) || 0) - 1);

      if ((incoming.get(nextPath) || 0) === 0) {
        queue.push(nextPath);
      }
    });
  }

  files.forEach((file) => {
    if (!ordered.find((entry) => entry.path === file.path)) {
      ordered.push(file);
    }
  });

  return ordered;
}

const rendererMap = {
  javascript: (program, version, options) => renderJavaScriptLike(program, "javascript", version, options),
  typescript: (program, version, options) => renderJavaScriptLike(program, "typescript", version, options),
  python: (program, _version, options) => renderPython(program, options),
  java: (program, _version, options) => renderJava(program, options),
  csharp: (program, _version, options) => renderCSharp(program, options),
  go: (program, _version, options) => renderGo(program, options),
  kotlin: (program, _version, options) => renderKotlin(program, options),
  swift: (program, _version, options) => renderSwift(program, options),
  rust: (program, _version, options) => renderRust(program, options),
  cpp: (program, _version, options) => renderCpp(program, options),
  dart: (program, _version, options) => renderDart(program, options),
  scala: (program, _version, options) => renderScala(program, options),
  php: (program, _version, options) => renderPhp(program, options)
};

export function generateCode({ pseudoCode, targetLanguageId, targetVersion }) {
  const profile = getLanguageProfile(targetLanguageId);

  if (!profile) {
    throw new Error(`Unknown target language: ${targetLanguageId}`);
  }

  const { artifact, warnings } = parsePseudoArtifact(pseudoCode);
  const renderer = rendererMap[targetLanguageId];
  let generatedCode = "";
  let bundleDetails = "Rendered a single program artifact.";

  if (artifact.type === "workspace") {
    const orderedFiles = topologicallyOrderFiles(artifact.files);
    const missingFileCount = orderedFiles.filter((file) => file.missing).length;

    generatedCode = orderedFiles
      .map((file) =>
        injectFileMetadata(
          renderer
            ? renderer(file.program, targetVersion, {
                includeEntryPoint: file.program.body.some((node) => node.type !== "function")
              })
            : "",
          targetLanguageId,
          file
        )
      )
      .join("\n\n");

    bundleDetails = `Rendered ${orderedFiles.length} generated file section(s) in dependency-aware order.${missingFileCount > 0 ? ` Included ${missingFileCount} inferred placeholder dependency file${missingFileCount === 1 ? "" : "s"}.` : ""}`;
  } else {
    generatedCode = renderer ? renderer(artifact, targetVersion, { includeEntryPoint: true }) : "";
  }

  return {
    generatedCode,
    warnings,
    rationale: [
      `Parsed pseudo-code into a shared ${artifact.type === "workspace" ? "workspace graph" : "workflow tree"} for ${profile.name}.`,
      `Rendered ${profile.name} ${targetVersion} syntax from the shared intermediate representation.`,
      bundleDetails,
      `Targeted the ${profile.family === "indent" ? "indentation-driven" : "brace-driven"} syntax family used by ${profile.name}.`,
      warnings.length > 0
        ? `Generation completed with ${warnings.length} parser warning(s).`
        : "Generation completed without parser warnings."
    ]
  };
}
