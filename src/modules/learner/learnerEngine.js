import { getLanguageProfile } from "../../data/languageProfiles.js";
import {
  getSemanticAnalysisLabel,
  rankSemanticConstructs,
  scoreSemanticAffinity
} from "./vectorSemanticEngine.js";

function titleCaseFromIdentifier(identifier) {
  return identifier
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function getFileExtension(languageId) {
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

function normalizePath(path) {
  const segments = [];

  path
    .replace(/\\/g, "/")
    .split("/")
    .forEach((segment) => {
      if (!segment || segment === ".") {
        return;
      }

      if (segment === "..") {
        segments.pop();
        return;
      }

      segments.push(segment);
    });

  return segments.join("/");
}

function dirname(path) {
  const normalized = normalizePath(path);
  const index = normalized.lastIndexOf("/");

  return index === -1 ? "" : normalized.slice(0, index);
}

function basename(path) {
  const normalized = normalizePath(path);
  const index = normalized.lastIndexOf("/");

  return index === -1 ? normalized : normalized.slice(index + 1);
}

function basenameWithoutExtension(path) {
  return basename(path).replace(/\.[^.]+$/, "");
}

function normalizeParameterName(parameter, parameterStyle = "bare") {
  const withoutDefault = parameter
    .split("=")[0]
    .trim()
    .replace(/^\.\.\./, "")
    .trim();

  if (!withoutDefault) {
    return "";
  }

  if (parameterStyle === "colon-type") {
    return withoutDefault
      .split(":")[0]
      .trim()
      .replace(/^(?:mut|var|val|let|inout|ref|out)\s+/, "")
      .replace(/^\$/, "")
      .trim();
  }

  if (parameterStyle === "trailing-type") {
    return withoutDefault
      .replace(/^\$/, "")
      .trim()
      .split(/\s+/)[0];
  }

  if (parameterStyle === "leading-type") {
    return withoutDefault
      .replace(/^\$/, "")
      .trim()
      .split(/\s+/)
      .pop();
  }

  if (parameterStyle === "sigil") {
    return withoutDefault
      .replace(/^\$/, "")
      .trim()
      .split(/\s+/)[0];
  }

  return withoutDefault
    .replace(/^\$/, "")
    .trim()
    .split(/\s+/)
    .pop();
}

function splitParameters(parameterSignature, parameterStyle) {
  if (!parameterSignature.trim()) {
    return "";
  }

  return parameterSignature
    .split(",")
    .map((parameter) => parameter.trim())
    .filter(Boolean)
    .map((parameter) => normalizeParameterName(parameter, parameterStyle))
    .filter(Boolean)
    .join(", ");
}

function cleanExpression(expression) {
  return expression
    .trim()
    .replace(/\$([A-Za-z_]\w*)/g, "$1")
    .replace(/;$/, "")
    .replace(/,$/, "")
    .trim();
}

function toPseudoCondition(rawCondition) {
  return cleanExpression(rawCondition)
    .replace(/\bnot\s+([A-Za-z_]\w*)\b/gi, "$1 IS EMPTY")
    .replace(/\!([A-Za-z_]\w*)\b/g, "$1 IS EMPTY")
    .replace(/\b([A-Za-z_][\w.]*)\.length\s*===\s*0\b/g, "$1 IS EMPTY")
    .replace(/\b([A-Za-z_][\w.]*)\.length\s*!==\s*0\b/g, "$1 IS NOT EMPTY")
    .replace(/\b([A-Za-z_][\w.]*)\.length\s*>\s*0\b/g, "$1 IS NOT EMPTY")
    .replace(/([A-Za-z_][\w.]*)\.isEmpty\(\)/g, "$1 IS EMPTY")
    .replace(/([A-Za-z_][\w.]*)\.isEmpty\b/g, "$1 IS EMPTY")
    .replace(/([A-Za-z_][\w.]*)\.is_empty\(\)/g, "$1 IS EMPTY")
    .replace(/([A-Za-z_][\w.]*)\.empty\(\)/g, "$1 IS EMPTY")
    .replace(/\b([A-Za-z_][\w.]*)\.Count\s*==\s*0\b/g, "$1 IS EMPTY")
    .replace(/\b([A-Za-z_][\w.]*)\.Count\s*>\s*0\b/g, "$1 IS NOT EMPTY")
    .replace(/count\(([A-Za-z_][\w.]*)\)\s*==\s*0/gi, "$1 IS EMPTY")
    .replace(/count\(([A-Za-z_][\w.]*)\)\s*>\s*0/gi, "$1 IS NOT EMPTY")
    .replace(/len\(([A-Za-z_][\w.]*)\)\s*==\s*0/gi, "$1 IS EMPTY")
    .replace(/len\(([A-Za-z_][\w.]*)\)\s*>\s*0/gi, "$1 IS NOT EMPTY")
    .replace(/!==/g, " NOT EQUAL TO ")
    .replace(/===/g, " EQUALS ")
    .replace(/!=/g, " NOT EQUAL TO ")
    .replace(/==/g, " EQUALS ")
    .replace(/\&\&/g, " AND ")
    .replace(/\|\|/g, " OR ")
    .replace(/\s+/g, " ")
    .trim();
}

function pushIndented(lines, depth, content) {
  lines.push(`${"  ".repeat(depth)}${content}`);
}

function closeBlock(type) {
  switch (type) {
    case "function":
      return "END FUNCTION";
    case "view":
      return "END VIEW";
    case "if":
      return "END IF";
    case "forEach":
      return "END FOR";
    case "while":
      return "END WHILE";
    case "layout":
      return "END LAYOUT";
    case "button":
      return "END BUTTON";
    case "renderEach":
      return "END RENDER";
    default:
      return "";
  }
}

function buildPatternLabels(patternCounts) {
  const labels = {
    assign: "State updates",
    button: "Interactive actions",
    call: "Procedure calls",
    declare: "Variable declarations",
    forEach: "Collection iteration",
    function: "Function definitions",
    if: "Conditional branches",
    layout: "Layout groups",
    print: "Output statements",
    renderEach: "Repeated UI content",
    return: "Return paths",
    state: "UI state values",
    text: "Text nodes",
    view: "View definitions",
    while: "Looping workflows"
  };

  return Object.entries(patternCounts)
    .sort((left, right) => right[1] - left[1])
    .map(([pattern, count]) => `${labels[pattern]} x${count}`);
}

function buildSyntaxInsights(profile, patternCounts, semanticSignals, workspaceMeta) {
  const baseInsights = [
    { label: "Function form", value: profile.syntaxGuide.functions },
    { label: "Block model", value: profile.syntaxGuide.blocks },
    { label: "Loop style", value: profile.syntaxGuide.loops },
    { label: "Output style", value: profile.syntaxGuide.output },
    { label: "Typing model", value: profile.syntaxGuide.typing },
    { label: "Analysis mode", value: "Local vector similarity plus dependency graph analysis" }
  ];

  const activePatterns = Object.entries(patternCounts)
    .filter(([, count]) => count > 0)
    .map(([pattern, count]) => `${pattern} (${count})`)
    .join(", ");

  if (activePatterns) {
    baseInsights.push({
      label: "Detected motifs",
      value: activePatterns
    });
  }

  if (semanticSignals.length > 0) {
    baseInsights.push({
      label: "Vector matches",
      value: semanticSignals.slice(0, 3).join(", ")
    });
  }

  if (workspaceMeta.fileCount > 1) {
    baseInsights.push({
      label: "Workspace graph",
      value: `${workspaceMeta.fileCount} files, ${workspaceMeta.edgeCount} relations, ${workspaceMeta.providedSymbolCount} exported symbols`
    });
  }

  return baseInsights;
}

function buildLogicSummary(patternCounts) {
  const functionCount = patternCounts.function || 0;
  const branchCount = patternCounts.if || 0;
  const loopCount = (patternCounts.forEach || 0) + (patternCounts.while || 0);
  const viewCount = patternCounts.view || 0;
  const layoutCount = patternCounts.layout || 0;
  const actionCount = patternCounts.button || 0;

  if (viewCount > 0 || layoutCount > 0 || actionCount > 0) {
    return `Detected ${viewCount} view definition${viewCount === 1 ? "" : "s"}, ${layoutCount} layout group${layoutCount === 1 ? "" : "s"}, ${actionCount} interactive action${actionCount === 1 ? "" : "s"}, ${branchCount} conditional branch${branchCount === 1 ? "" : "es"}, and ${loopCount} loop or iteration path${loopCount === 1 ? "" : "s"}.`;
  }

  return `Detected ${functionCount} function block${functionCount === 1 ? "" : "s"}, ${branchCount} conditional branch${branchCount === 1 ? "" : "es"}, and ${loopCount} loop or iteration path${loopCount === 1 ? "" : "s"}.`;
}

function stripTrailingBlockToken(line) {
  return line
    .trim()
    .replace(/\{$/, "")
    .replace(/:\s*$/, "")
    .trim();
}

function getIdentifiers(segment) {
  return segment.match(/\$?[A-Za-z_]\w*/g) || [];
}

function getLastIdentifier(segment) {
  const identifiers = getIdentifiers(segment);
  return identifiers.length > 0 ? identifiers[identifiers.length - 1].replace(/^\$/, "") : "";
}

function extractParenthesizedContent(line) {
  const start = line.indexOf("(");
  const end = line.lastIndexOf(")");

  if (start === -1 || end === -1 || end <= start) {
    return "";
  }

  return line.slice(start + 1, end).trim();
}

function splitOnce(value, separator) {
  const index = value.indexOf(separator);

  if (index === -1) {
    return ["", ""];
  }

  return [value.slice(0, index), value.slice(index + separator.length)];
}

function findAssignmentOperator(line) {
  for (let index = 0; index < line.length; index += 1) {
    const current = line[index];
    const next = line[index + 1] || "";
    const previous = line[index - 1] || "";

    if ((current === "+" || current === "-" || current === "*" || current === "/") && next === "=") {
      return { index, size: 2, operator: `${current}=` };
    }

    if (current === ":" && next === "=") {
      return { index, size: 2, operator: ":=" };
    }

    if (
      current === "=" &&
      previous !== "=" &&
      previous !== "!" &&
      previous !== "<" &&
      previous !== ">" &&
      next !== "=" &&
      next !== ">"
    ) {
      return { index, size: 1, operator: "=" };
    }
  }

  return null;
}

function extractBindingName(bindingSegment, profile, declaration = true) {
  let binding = bindingSegment.trim();

  switch (profile.id) {
    case "javascript":
    case "typescript":
      binding = binding.replace(/^(?:const|let|var)\s+/, "");
      binding = binding.split(":")[0].trim();
      return getLastIdentifier(binding);
    case "java":
    case "csharp":
    case "cpp":
    case "dart":
      return normalizeParameterName(binding, "leading-type");
    case "kotlin":
    case "swift":
    case "scala":
      binding = binding.replace(/^(?:val|var|let)\s+/, "");
      return getLastIdentifier(binding.split(":")[0]);
    case "rust":
      binding = binding.replace(/^let\s+(?:mut\s+)?/, "");
      return getLastIdentifier(binding);
    case "php":
      return getLastIdentifier(binding.replace(/^\$/, ""));
    case "go":
      if (declaration && binding.startsWith("var ")) {
        return getLastIdentifier(binding.replace(/^var\s+/, ""));
      }
      return getLastIdentifier(binding);
    default:
      return getLastIdentifier(binding);
  }
}

function extractCondition(line) {
  const stripped = stripTrailingBlockToken(line);
  const controlUsesWrappedCondition = /^(?:if|while|for|foreach)\s*\(/i.test(stripped);
  const parenthesizedContent = controlUsesWrappedCondition
    ? extractParenthesizedContent(stripped)
    : "";

  if (parenthesizedContent) {
    return cleanExpression(parenthesizedContent);
  }

  const firstSpace = stripped.indexOf(" ");

  if (firstSpace === -1) {
    return "";
  }

  return cleanExpression(stripped.slice(firstSpace + 1));
}

function extractCallTargetsFromExpression(expression) {
  const reserved = new Set([
    "if",
    "for",
    "while",
    "switch",
    "catch",
    "return",
    "print",
    "println",
    "log",
    "count",
    "len",
    "require",
    "include",
    "echo"
  ]);

  return [...new Set(
    cleanExpression(expression)
      .replace(/\$([A-Za-z_]\w*)/g, "$1")
      .match(/\b([A-Za-z_]\w*)\s*\(/g)
      ?.map((match) => match.replace(/\s*\($/, ""))
      .filter((name) => !reserved.has(name)) || []
  )];
}

function extractFunctionStatement(line, profile, semanticLabel) {
  const stripped = stripTrailingBlockToken(line);
  const parameterSegment = extractParenthesizedContent(stripped);
  const headerBeforeParameters = stripped.includes("(")
    ? stripped.slice(0, stripped.indexOf("("))
    : stripped;
  const functionName = getLastIdentifier(headerBeforeParameters);
  const parameterList = splitParameters(parameterSegment, profile.parameterStyle);
  const symbols = parameterList
    ? parameterList.split(",").map((entry) => entry.trim()).filter(Boolean)
    : [];

  if (!functionName) {
    return null;
  }

  return {
    type: "function",
    opensBlock: true,
    pseudo: `DEFINE FUNCTION ${functionName}(${parameterList})`,
    symbols,
    functionName,
    semanticLabel
  };
}

function extractForEachStatement(line, profile, semanticLabel) {
  const stripped = stripTrailingBlockToken(line);
  let iterator = "";
  let collection = "";

  switch (profile.id) {
    case "javascript":
    case "typescript":
      if (stripped.includes(".forEach(") && stripped.includes("=>")) {
        collection = cleanExpression(stripped.slice(0, stripped.indexOf(".forEach(")));
        iterator = getLastIdentifier(
          stripped.slice(stripped.indexOf(".forEach(") + 9, stripped.indexOf("=>"))
        );
      } else {
        const [left, right] = splitOnce(extractParenthesizedContent(stripped), " of ");
        iterator = getLastIdentifier(left);
        collection = cleanExpression(right);
      }
      break;
    case "python":
    case "swift":
    case "rust": {
      const [left, right] = splitOnce(stripped.slice(stripped.indexOf(" ") + 1), " in ");
      iterator = getLastIdentifier(left);
      collection = cleanExpression(right);
      break;
    }
    case "java":
    case "cpp": {
      const [left, right] = splitOnce(extractParenthesizedContent(stripped), ":");
      iterator = getLastIdentifier(left);
      collection = cleanExpression(right);
      break;
    }
    case "csharp":
    case "kotlin":
    case "dart": {
      const [left, right] = splitOnce(extractParenthesizedContent(stripped), " in ");
      iterator = getLastIdentifier(left);
      collection = cleanExpression(right);
      break;
    }
    case "go": {
      const rangePosition = stripped.indexOf("range ");

      if (rangePosition !== -1) {
        collection = cleanExpression(stripped.slice(rangePosition + 6));
        iterator = getLastIdentifier(
          stripped.slice(stripped.indexOf(" ") + 1, rangePosition).replace(/:=\s*$/, "")
        );
      }

      break;
    }
    case "scala": {
      const [left, right] = splitOnce(extractParenthesizedContent(stripped), "<-");
      iterator = getLastIdentifier(left);
      collection = cleanExpression(right);
      break;
    }
    case "php": {
      const [left, right] = splitOnce(extractParenthesizedContent(stripped), " as ");
      iterator = getLastIdentifier(right);
      collection = cleanExpression(left);
      break;
    }
    default:
      break;
  }

  if (!iterator || !collection) {
    return null;
  }

  return {
    type: "forEach",
    opensBlock: true,
    pseudo: `FOR EACH ${iterator} IN ${collection}`,
    symbols: [iterator],
    semanticLabel
  };
}

function extractPrintStatement(line, profile, semanticLabel) {
  const stripped = line.trim();
  let value = "";

  if (profile.id === "cpp" && stripped.includes("<<")) {
    const firstShift = stripped.indexOf("<<");
    const lastShift = stripped.lastIndexOf("<<");
    value = cleanExpression(stripped.slice(firstShift + 2, lastShift));
  } else if (profile.id === "php") {
    value = cleanExpression(stripped.slice(stripped.indexOf(" ") + 1));
  } else {
    value = extractParenthesizedContent(stripped);

    if (profile.id === "rust" && value.includes(",")) {
      const parts = value.split(",").map((entry) => entry.trim());

      if (parts.length > 1 && /^["'].*["']$/.test(parts[0])) {
        value = parts.slice(1).join(", ");
      }
    }

    if (!value) {
      value = cleanExpression(stripped.slice(stripped.indexOf(" ") + 1));
    }
  }

  if (!value) {
    return null;
  }

  return {
    type: "print",
    opensBlock: false,
    pseudo: `PRINT ${cleanExpression(value)}`,
    value: cleanExpression(value),
    semanticLabel
  };
}

function extractReturnStatement(line, semanticLabel) {
  const stripped = stripTrailingBlockToken(line);
  const firstSpace = stripped.indexOf(" ");
  const value = firstSpace === -1 ? "" : cleanExpression(stripped.slice(firstSpace + 1));

  return {
    type: "return",
    opensBlock: false,
    pseudo: value ? `RETURN ${value}` : "RETURN",
    value,
    semanticLabel
  };
}

function extractCallStatement(line, semanticLabel) {
  const expression = cleanExpression(stripTrailingBlockToken(line));

  if (!expression) {
    return null;
  }

  return {
    type: "call",
    opensBlock: false,
    pseudo: `CALL ${expression}`,
    expression,
    semanticLabel
  };
}

function extractBindingStatement(line, profile, type, semanticLabel) {
  const operator = findAssignmentOperator(line);

  if (!operator) {
    return null;
  }

  const left = line.slice(0, operator.index).trim();
  const right = line.slice(operator.index + operator.size).trim();
  const bindingName = extractBindingName(left, profile, type === "declare");
  const rightExpression = cleanExpression(right);

  if (!bindingName || !rightExpression) {
    return null;
  }

  if (operator.operator !== "=" && operator.operator !== ":=" && type === "declare") {
    return null;
  }

  const compoundMap = {
    "+=": `${bindingName} + ${rightExpression}`,
    "-=": `${bindingName} - ${rightExpression}`,
    "*=": `${bindingName} * ${rightExpression}`,
    "/=": `${bindingName} / ${rightExpression}`
  };
  const expression = compoundMap[operator.operator] || rightExpression;

  return {
    type,
    opensBlock: false,
    pseudo:
      type === "declare"
        ? `DECLARE ${bindingName} = ${expression}`
        : `SET ${bindingName} TO ${expression}`,
    symbols: type === "declare" ? [bindingName] : [],
    bindingName,
    expression,
    semanticLabel
  };
}

function buildStatementFromType(line, profile, type, semanticLabel) {
  switch (type) {
    case "function":
      return extractFunctionStatement(line, profile, semanticLabel);
    case "if":
      return {
        type: "if",
        opensBlock: true,
        pseudo: `IF ${toPseudoCondition(extractCondition(line))} THEN`,
        condition: extractCondition(line),
        semanticLabel
      };
    case "else":
      return {
        type: "else",
        opensBlock: false,
        pseudo: "ELSE",
        semanticLabel
      };
    case "forEach":
      return extractForEachStatement(line, profile, semanticLabel);
    case "while":
      return {
        type: "while",
        opensBlock: true,
        pseudo: `WHILE ${toPseudoCondition(extractCondition(line))}`,
        condition: extractCondition(line),
        semanticLabel
      };
    case "print":
      return extractPrintStatement(line, profile, semanticLabel);
    case "return":
      return extractReturnStatement(line, semanticLabel);
    case "declare":
      return extractBindingStatement(line, profile, "declare", semanticLabel);
    case "assign":
      return extractBindingStatement(line, profile, "assign", semanticLabel);
    case "call":
      return extractCallStatement(line, semanticLabel);
    default:
      return null;
  }
}

function hasExplicitDeclarationSignal(line, profile) {
  const trimmed = line.trim();

  return (
    ((profile.id === "javascript" || profile.id === "typescript") &&
      /^(?:const|let|var)\s+/.test(trimmed)) ||
    (profile.id === "go" && (trimmed.includes(":=") || /^var\s+/.test(trimmed))) ||
    ((profile.id === "kotlin" || profile.id === "swift" || profile.id === "scala") &&
      /^(?:val|var|let)\s+/.test(trimmed)) ||
    (profile.id === "rust" && /^let\s+/.test(trimmed)) ||
    (profile.id === "dart" && /^(?:final|var)\s+/.test(trimmed)) ||
    (profile.id === "python" && Boolean(findAssignmentOperator(trimmed)))
  );
}

function reorderAssignmentCandidates(candidates, line, profile, context) {
  const hasDeclare = candidates.some((candidate) => candidate.type === "declare");
  const hasAssign = candidates.some((candidate) => candidate.type === "assign");

  if (!hasDeclare || !hasAssign) {
    return candidates;
  }

  const operator = findAssignmentOperator(line);

  if (!operator) {
    return candidates;
  }

  const bindingName = extractBindingName(line.slice(0, operator.index), profile, true);

  if (!bindingName) {
    return candidates;
  }

  const preferredType = hasExplicitDeclarationSignal(line, profile)
    ? "declare"
    : context.knownSymbols.has(bindingName)
      ? "assign"
      : "declare";

  return [...candidates].sort((left, right) => {
    if (left.type === preferredType && right.type !== preferredType) {
      return -1;
    }

    if (right.type === preferredType && left.type !== preferredType) {
      return 1;
    }

    return right.score - left.score;
  });
}

function classifySemanticLine(line, profile, context) {
  const rankedCandidates = reorderAssignmentCandidates(
    rankSemanticConstructs(profile.id, line, 6),
    line,
    profile,
    context
  );
  const semanticLabel = getSemanticAnalysisLabel(rankedCandidates);
  const scoreThresholds = {
    function: 0.2,
    if: 0.22,
    else: 0.28,
    forEach: 0.2,
    while: 0.22,
    print: 0.18,
    return: 0.18,
    declare: 0.16,
    assign: 0.16,
    call: 0.15
  };

  for (const candidate of rankedCandidates) {
    if (candidate.score < (scoreThresholds[candidate.type] || 0.2)) {
      continue;
    }

    const statement = buildStatementFromType(line, profile, candidate.type, semanticLabel);

    if (statement) {
      return statement;
    }
  }

  return null;
}

function applyStatementSymbols(statement, context) {
  if (!statement?.symbols) {
    return;
  }

  statement.symbols.forEach((symbol) => {
    if (symbol) {
      context.knownSymbols.add(symbol);
    }
  });
}

function extractCallTargetsFromStatement(statement) {
  if (!statement) {
    return [];
  }

  if (statement.type === "call") {
    return extractCallTargetsFromExpression(statement.expression || "");
  }

  if (statement.type === "declare" || statement.type === "assign") {
    return extractCallTargetsFromExpression(statement.expression || "");
  }

  if (statement.type === "return") {
    return extractCallTargetsFromExpression(statement.value || "");
  }

  if (statement.type === "if" || statement.type === "while") {
    return extractCallTargetsFromExpression(statement.condition || "");
  }

  if (statement.type === "print") {
    return extractCallTargetsFromExpression(statement.value || "");
  }

  if (statement.type === "state" || statement.type === "text") {
    return extractCallTargetsFromExpression(statement.value || "");
  }

  return [];
}

function getSemanticLabelForLine(profile, line) {
  return getSemanticAnalysisLabel(rankSemanticConstructs(profile.id, line, 6));
}

function createUiViewStatement(name, semanticLabel) {
  return {
    type: "view",
    opensBlock: true,
    pseudo: `DEFINE VIEW ${name}`,
    functionName: name,
    semanticLabel
  };
}

function createUiStateStatement(name, value, semanticLabel) {
  return {
    type: "state",
    opensBlock: false,
    pseudo: `DECLARE STATE ${name} = ${cleanExpression(value)}`,
    value: cleanExpression(value),
    symbols: [name],
    semanticLabel
  };
}

function createUiLayoutStatement(kind, semanticLabel) {
  return {
    type: "layout",
    opensBlock: true,
    pseudo: `OPEN LAYOUT ${kind}`,
    semanticLabel
  };
}

function createUiTextStatement(value, semanticLabel) {
  return {
    type: "text",
    opensBlock: false,
    pseudo: `SHOW TEXT ${cleanExpression(value)}`,
    value: cleanExpression(value),
    semanticLabel
  };
}

function createUiButtonStatement(label, semanticLabel) {
  const cleanedLabel = cleanExpression(label || "");

  return {
    type: "button",
    opensBlock: true,
    pseudo: cleanedLabel ? `BUTTON ${cleanedLabel}` : "BUTTON",
    semanticLabel
  };
}

function createUiRenderEachStatement(iterator, collection, semanticLabel) {
  return {
    type: "renderEach",
    opensBlock: true,
    pseudo: `RENDER EACH ${iterator} IN ${cleanExpression(collection)}`,
    symbols: [iterator],
    semanticLabel
  };
}

function extractUiActionStatement(actionLine, profile, context) {
  const semanticLabel = getSemanticLabelForLine(profile, actionLine);
  const operator = findAssignmentOperator(actionLine);

  if (operator) {
    const bindingName = extractBindingName(actionLine.slice(0, operator.index), profile, true);
    const preferredType = operator.operator !== "=" && operator.operator !== ":="
      ? "assign"
      : hasExplicitDeclarationSignal(actionLine, profile) || !context.knownSymbols.has(bindingName)
        ? "declare"
        : "assign";

    return (
      extractBindingStatement(actionLine, profile, preferredType, semanticLabel) ||
      extractBindingStatement(
        actionLine,
        profile,
        preferredType === "declare" ? "assign" : "declare",
        semanticLabel
      )
    );
  }

  return classifySemanticLine(actionLine, profile, context);
}

function recordParsedStatement({
  statement,
  bodyLines,
  stack,
  patternCounts,
  semanticSignals,
  context,
  providedSymbols,
  referencedCalls
}) {
  patternCounts[statement.type] = (patternCounts[statement.type] || 0) + 1;
  pushIndented(bodyLines, stack.length, statement.pseudo);
  semanticSignals.push(statement.semanticLabel);
  applyStatementSymbols(statement, context);
  extractCallTargetsFromStatement(statement).forEach((callName) => referencedCalls.add(callName));

  if (statement.functionName) {
    providedSymbols.add(statement.functionName);
  }

  if (statement.opensBlock) {
    stack.push({ type: statement.type });
  }
}

function deriveProgramName(profile, sourceCode, sampleLabel, programNameOverride = "") {
  if (programNameOverride) {
    return titleCaseFromIdentifier(programNameOverride);
  }

  const context = {
    knownSymbols: new Set()
  };

  const firstFunction = sourceCode
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => classifySemanticLine(line, profile, context))
    .find((statement) => statement?.type === "function" && statement.functionName);

  if (firstFunction?.functionName) {
    return `${titleCaseFromIdentifier(firstFunction.functionName)} Workflow`;
  }

  if (sampleLabel) {
    return sampleLabel;
  }

  return `${profile.name} Workflow`;
}

function finalizeStructuredParseResult({
  programName,
  bodyLines,
  patternCounts,
  semanticSignals,
  providedSymbols,
  referencedCalls
}) {
  return {
    programName,
    patternCounts,
    bodyLines,
    semanticSignals,
    providedSymbols: [...providedSymbols],
    referencedCalls: [...referencedCalls],
    pseudoCode: [`START PROGRAM ${programName}`, ...bodyLines, "END PROGRAM"].join("\n")
  };
}

function extractQuotedLiteral(value) {
  return value.match(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/)?.[0] || "";
}

function normalizeUiValue(value) {
  const cleaned = cleanExpression(value);

  if (!cleaned) {
    return "\"\"";
  }

  if (/^\{.*\}$/.test(cleaned)) {
    return cleanExpression(cleaned.slice(1, -1));
  }

  if (/^"(?:\\.|[^"\\])*"$/.test(cleaned) || /^'(?:\\.|[^'\\])*'$/.test(cleaned)) {
    return cleaned;
  }

  if (/^[A-Za-z_][\w.()]*$/.test(cleaned)) {
    return cleaned;
  }

  return JSON.stringify(cleaned);
}

function extractNamedValue(segment, key) {
  const match = segment.match(new RegExp(`${key}\\s*[:=]\\s*([^,\\)]+)`));
  return match ? cleanExpression(match[1]) : "";
}

function mapUiLayoutKind(kind) {
  const lookup = {
    NavigationStack: "NAVIGATION",
    VStack: "VERTICAL",
    HStack: "HORIZONTAL",
    ZStack: "OVERLAY",
    Group: "SURFACE",
    Form: "FORM",
    List: "LIST",
    ScrollView: "SCROLL",
    Column: "VERTICAL",
    Row: "HORIZONTAL",
    Box: "OVERLAY",
    LazyColumn: "LIST",
    LazyRow: "HORIZONTAL",
    Scaffold: "SURFACE",
    Surface: "SURFACE",
    FlowRow: "HORIZONTAL",
    FlowColumn: "VERTICAL",
    div: "SURFACE",
    section: "SURFACE",
    main: "SURFACE",
    article: "SURFACE",
    aside: "SURFACE",
    header: "SURFACE",
    footer: "SURFACE",
    nav: "NAVIGATION",
    form: "FORM",
    ul: "LIST",
    ol: "LIST",
    ColumnWidget: "VERTICAL",
    RowWidget: "HORIZONTAL",
    Stack: "OVERLAY",
    ListView: "LIST",
    SingleChildScrollView: "SCROLL",
    Padding: "SURFACE",
    Container: "SURFACE",
    SafeArea: "SURFACE",
    Center: "SURFACE",
    ScaffoldWidget: "SURFACE"
  };

  return lookup[kind] || "SURFACE";
}

function parseUiBraceSource(profile, sourceCode, sampleLabel, programNameOverride, detectStatement, state = {}) {
  const bodyLines = [];
  const stack = [];
  const patternCounts = {};
  const semanticSignals = [];
  const context = {
    knownSymbols: new Set()
  };
  const providedSymbols = new Set();
  const referencedCalls = new Set();
  let pendingIfClose = false;
  const normalizedSource = sourceCode.replace(/\}\s*else/g, "}\nelse");
  const programName = deriveProgramName(
    profile,
    sourceCode,
    sampleLabel,
    programNameOverride
  );

  normalizedSource.split(/\r?\n/).forEach((rawLine) => {
    let line = rawLine.trim();

    if (!line || line.startsWith("//") || line.startsWith("#") || isDependencyDirective(line, profile)) {
      return;
    }

    while (line.startsWith("}")) {
      line = line.slice(1).trim();
      const closedBlock = stack.pop();

      if (!closedBlock) {
        continue;
      }

      if (closedBlock.type === "if") {
        pendingIfClose = true;
      } else {
        pushIndented(bodyLines, stack.length, closeBlock(closedBlock.type));
      }
    }

    if (!line) {
      return;
    }

    const uiStatement = detectStatement(line, state, context);

    if (pendingIfClose && uiStatement?.type !== "else") {
      pushIndented(bodyLines, stack.length, "END IF");
      pendingIfClose = false;
    }

    if (uiStatement?.skip) {
      return;
    }

    const statement = uiStatement || extractUiActionStatement(line, profile, context);

    if (!statement) {
      return;
    }

    if (statement.type === "else" && pendingIfClose) {
      pushIndented(bodyLines, stack.length, "ELSE");
      stack.push({ type: "if" });
      pendingIfClose = false;
      semanticSignals.push(statement.semanticLabel);
      return;
    }

    recordParsedStatement({
      statement,
      bodyLines,
      stack,
      patternCounts,
      semanticSignals,
      context,
      providedSymbols,
      referencedCalls
    });

    if (statement.afterOpenStatements?.length) {
      statement.afterOpenStatements.forEach((nestedStatement) => {
        recordParsedStatement({
          statement: nestedStatement,
          bodyLines,
          stack,
          patternCounts,
          semanticSignals,
          context,
          providedSymbols,
          referencedCalls
        });
      });
    }
  });

  if (pendingIfClose) {
    pushIndented(bodyLines, stack.length, "END IF");
  }

  while (stack.length > 0) {
    const block = stack.pop();
    pushIndented(bodyLines, stack.length, closeBlock(block.type));
  }

  return finalizeStructuredParseResult({
    programName,
    bodyLines,
    patternCounts,
    semanticSignals,
    providedSymbols,
    referencedCalls
  });
}

function detectSwiftUiStatement(profile, line) {
  const semanticLabel = getSemanticLabelForLine(profile, line);
  let match = line.match(/^struct\s+([A-Za-z_]\w*)\s*:\s*View\s*\{?$/);

  if (match) {
    return createUiViewStatement(match[1], semanticLabel);
  }

  match = line.match(/^@State(?:Object| private| private\(set\)| private\(set\))?.*\bvar\s+([A-Za-z_]\w*)(?::\s*[^=]+)?\s*=\s*(.+)$/);

  if (match) {
    return createUiStateStatement(match[1], match[2], semanticLabel);
  }

  if (/^import\s+SwiftUI\b/.test(line) || /^var\s+body\s*:\s*some\s+View\s*\{?$/i.test(line)) {
    return { skip: true };
  }

  match = line.match(/^(NavigationStack|VStack|HStack|ZStack|Group|Form|List|ScrollView)\b.*\{?$/);

  if (match) {
    return createUiLayoutStatement(mapUiLayoutKind(match[1]), semanticLabel);
  }

  match = line.match(/^Text\s*\((.+)\)\s*$/);

  if (match) {
    const value = extractNamedValue(match[1], "verbatim") || normalizeUiValue(match[1]);
    return createUiTextStatement(value, semanticLabel);
  }

  match = line.match(/^Button\s*\((.+)\)\s*\{?$/);

  if (match) {
    const label = extractQuotedLiteral(match[1]) || "";
    return createUiButtonStatement(label, semanticLabel);
  }

  match = line.match(/^ForEach\s*\((.+?)\)\s*\{\s*([A-Za-z_]\w*)\s+in\s*$/);

  if (match) {
    const collection = cleanExpression(match[1].split(",")[0]);
    return createUiRenderEachStatement(match[2], collection, semanticLabel);
  }

  return null;
}

function parseSwiftUiSource(profile, sourceCode, sampleLabel, programNameOverride = "") {
  return parseUiBraceSource(
    profile,
    sourceCode,
    sampleLabel,
    programNameOverride,
    (line) => detectSwiftUiStatement(profile, line)
  );
}

function detectComposeStatement(profile, line, state, context) {
  const semanticLabel = getSemanticLabelForLine(profile, line);
  let match = line.match(/^@Composable\b/);

  if (match) {
    state.nextComposable = true;
    return { skip: true };
  }

  if (/^@Preview\b/.test(line) || /^import\s+/.test(line)) {
    return { skip: true };
  }

  match = line.match(/^(?:private\s+)?fun\s+([A-Za-z_]\w*)\(([^)]*)\)\s*(?::\s*[\w<>\[\]\?\.]+)?\s*\{?$/);

  if (match && state.nextComposable) {
    state.nextComposable = false;
    return createUiViewStatement(match[1], semanticLabel);
  }

  match = line.match(/^(?:var|val)\s+([A-Za-z_]\w*)\s+by\s+remember\s*\{\s*mutableStateOf\((.+)\)\s*\}$/);

  if (match) {
    return createUiStateStatement(match[1], match[2], semanticLabel);
  }

  match = line.match(/^(Column|Row|Box|LazyColumn|LazyRow|Scaffold|Surface|FlowRow|FlowColumn)\b.*\{?$/);

  if (match) {
    return createUiLayoutStatement(mapUiLayoutKind(match[1]), semanticLabel);
  }

  match = line.match(/^Text\s*\((.+)\)\s*$/);

  if (match) {
    const value = extractNamedValue(match[1], "text") || normalizeUiValue(match[1]);
    return createUiTextStatement(value, semanticLabel);
  }

  match = line.match(/^(?:Button|TextButton|OutlinedButton|ElevatedButton|FilledTonalButton)\b.*\{?$/);

  if (match) {
    const buttonStatement = createUiButtonStatement("", semanticLabel);
    const inlineActionMatch = line.match(/onClick\s*=\s*\{\s*(.+?)\s*\}/);

    if (inlineActionMatch) {
      const inlineAction = extractUiActionStatement(inlineActionMatch[1], profile, context);

      if (inlineAction) {
        buttonStatement.afterOpenStatements = [inlineAction];
      }
    }

    return buttonStatement;
  }

  match = line.match(/^items(?:Indexed)?\((.+)\)\s*\{\s*(?:[A-Za-z_]\w*\s*,\s*)?([A-Za-z_]\w*)\s*->\s*$/);

  if (match) {
    return createUiRenderEachStatement(match[2], match[1], semanticLabel);
  }

  match = line.match(/^([A-Za-z_]\w*)\.forEach\s*\{\s*([A-Za-z_]\w*)\s*->\s*$/);

  if (match) {
    return createUiRenderEachStatement(match[2], match[1], semanticLabel);
  }

  return null;
}

function parseComposeSource(profile, sourceCode, sampleLabel, programNameOverride = "") {
  return parseUiBraceSource(
    profile,
    sourceCode,
    sampleLabel,
    programNameOverride,
    (line, state, context) => detectComposeStatement(profile, line, state, context),
    {
      nextComposable: false
    }
  );
}

function extractReactInlineAction(line, stateSetters, profile) {
  const semanticLabel = getSemanticLabelForLine(profile, line);
  const setterCall = line.match(/onClick=\{\(\)\s*=>\s*([A-Za-z_]\w*)\((.+)\)\}/);

  if (setterCall && stateSetters.has(setterCall[1])) {
    return {
      type: "assign",
      opensBlock: false,
      pseudo: `SET ${stateSetters.get(setterCall[1])} TO ${cleanExpression(setterCall[2])}`,
      expression: cleanExpression(setterCall[2]),
      bindingName: stateSetters.get(setterCall[1]),
      semanticLabel
    };
  }

  const callMatch = line.match(/onClick=\{\(\)\s*=>\s*([A-Za-z_]\w*)\((.*)\)\}/);

  if (callMatch) {
    return extractCallStatement(`${callMatch[1]}(${callMatch[2]})`, semanticLabel);
  }

  return null;
}

function parseReactUiSource(profile, sourceCode, sampleLabel, programNameOverride = "") {
  const bodyLines = [];
  const stack = [];
  const patternCounts = {};
  const semanticSignals = [];
  const context = {
    knownSymbols: new Set()
  };
  const providedSymbols = new Set();
  const referencedCalls = new Set();
  const programName = deriveProgramName(profile, sourceCode, sampleLabel, programNameOverride);
  const stateSetters = new Map();
  const lines = sourceCode.split(/\r?\n/);
  let inJsx = false;

  function record(statement) {
    recordParsedStatement({
      statement,
      bodyLines,
      stack,
      patternCounts,
      semanticSignals,
      context,
      providedSymbols,
      referencedCalls
    });
  }

  function closeUntil(type) {
    while (stack.length > 0) {
      const block = stack.pop();
      pushIndented(bodyLines, stack.length, closeBlock(block.type));

      if (block.type === type) {
        break;
      }
    }
  }

  lines.forEach((rawLine) => {
    const line = rawLine.trim();

    if (!line || line.startsWith("//") || line.startsWith("import ")) {
      return;
    }

    let match = line.match(/^(?:export\s+default\s+)?function\s+([A-Z][A-Za-z0-9_]*)\s*\(/);

    if (!match) {
      match = line.match(/^(?:export\s+const|const)\s+([A-Z][A-Za-z0-9_]*)\s*(?::\s*React\.\w+)?\s*=\s*\([^)]*\)\s*=>\s*\{?$/);
    }

    if (match) {
      if (stack.some((entry) => entry.type === "view")) {
        closeUntil("view");
      }

      record(createUiViewStatement(match[1], getSemanticLabelForLine(profile, line)));
      return;
    }

    match = line.match(/^const\s*\[\s*([A-Za-z_]\w*)\s*,\s*([A-Za-z_]\w*)\s*\]\s*=\s*useState(?:<[^>]+>)?\((.+)\);?$/);

    if (match) {
      stateSetters.set(match[2], match[1]);
      record(createUiStateStatement(match[1], match[3], getSemanticLabelForLine(profile, line)));
      return;
    }

    if (/^return\s*\($/.test(line) || /^return\s*</.test(line)) {
      inJsx = true;
      return;
    }

    if (!inJsx) {
      return;
    }

    if (/^\);?$/.test(line)) {
      inJsx = false;
      return;
    }

    match = line.match(/^\{(.+)\.map\(\(?([A-Za-z_]\w*)\)?\s*=>\s*\(?$/);

    if (match) {
      record(createUiRenderEachStatement(match[2], match[1], getSemanticLabelForLine(profile, line)));
      return;
    }

    if (line.includes("))}") || line.includes("})}")) {
      const top = stack[stack.length - 1];

      if (top?.type === "renderEach") {
        stack.pop();
        pushIndented(bodyLines, stack.length, closeBlock("renderEach"));
      }

      return;
    }

    match = line.match(/^<button\b([\s\S]*)>([\s\S]*)<\/button>$/);

    if (match) {
      const rawLabel = match[2]?.trim() || "Action";
      const buttonLabel = rawLabel.startsWith("{")
        ? normalizeUiValue(rawLabel)
        : JSON.stringify(cleanExpression(rawLabel));
      const buttonStatement = createUiButtonStatement(buttonLabel, getSemanticLabelForLine(profile, line));
      record(buttonStatement);
      const action = extractReactInlineAction(line, stateSetters, profile);

      if (action) {
        recordParsedStatement({
          statement: action,
          bodyLines,
          stack,
          patternCounts,
          semanticSignals,
          context,
          providedSymbols,
          referencedCalls
        });
      }

      const buttonBlock = stack.pop();
      pushIndented(bodyLines, stack.length, closeBlock(buttonBlock.type));
      return;
    }

    match = line.match(/^<([A-Za-z][A-Za-z0-9]*)\b([^>]*)>(.*)<\/\1>$/);

    if (match) {
      const tagName = match[1].toLowerCase();
      const rawContent = match[3].trim();
      const content = rawContent.startsWith("{")
        ? normalizeUiValue(rawContent)
        : JSON.stringify(cleanExpression(rawContent));

      if (["h1", "h2", "h3", "p", "span", "label", "strong", "em"].includes(tagName)) {
        record(createUiTextStatement(content || "\"\"", getSemanticLabelForLine(profile, line)));
        return;
      }

      if (["div", "section", "main", "article", "aside", "header", "footer", "nav", "form", "ul", "ol"].includes(tagName)) {
        record(createUiLayoutStatement(mapUiLayoutKind(tagName), getSemanticLabelForLine(profile, line)));

        if (content) {
          record(createUiTextStatement(content, getSemanticLabelForLine(profile, line)));
        }

        const layoutBlock = stack.pop();
        pushIndented(bodyLines, stack.length, closeBlock(layoutBlock.type));
      }

      return;
    }

    match = line.match(/^<([A-Za-z][A-Za-z0-9]*)\b[^>]*>$/);

    if (match) {
      const tagName = match[1].toLowerCase();

      if (tagName === "button") {
        record(createUiButtonStatement("", getSemanticLabelForLine(profile, line)));
        const action = extractReactInlineAction(line, stateSetters, profile);

        if (action) {
          recordParsedStatement({
            statement: action,
            bodyLines,
            stack,
            patternCounts,
            semanticSignals,
            context,
            providedSymbols,
            referencedCalls
          });
        }

        return;
      }

      if (["div", "section", "main", "article", "aside", "header", "footer", "nav", "form", "ul", "ol"].includes(tagName)) {
        record(createUiLayoutStatement(mapUiLayoutKind(tagName), getSemanticLabelForLine(profile, line)));
      }

      return;
    }

    if (/^<\/button>/.test(line)) {
      const top = stack[stack.length - 1];

      if (top?.type === "button") {
        stack.pop();
        pushIndented(bodyLines, stack.length, closeBlock("button"));
      }

      return;
    }

    match = line.match(/^<\/([A-Za-z][A-Za-z0-9]*)>$/);

    if (match) {
      const top = stack[stack.length - 1];

      if (top?.type === "layout") {
        stack.pop();
        pushIndented(bodyLines, stack.length, closeBlock("layout"));
      }

      return;
    }
  });

  while (stack.length > 0) {
    const block = stack.pop();
    pushIndented(bodyLines, stack.length, closeBlock(block.type));
  }

  return finalizeStructuredParseResult({
    programName,
    bodyLines,
    patternCounts,
    semanticSignals,
    providedSymbols,
    referencedCalls
  });
}

function parseFlutterUiSource(profile, sourceCode, sampleLabel, programNameOverride = "") {
  const bodyLines = [];
  const stack = [];
  const patternCounts = {};
  const semanticSignals = [];
  const context = {
    knownSymbols: new Set()
  };
  const providedSymbols = new Set();
  const referencedCalls = new Set();
  const programName = deriveProgramName(profile, sourceCode, sampleLabel, programNameOverride);
  const lines = sourceCode.split(/\r?\n/);
  let currentViewName = "";
  let insideBuild = false;
  let insideStateClass = false;
  let insideButtonAction = false;

  function record(statement) {
    recordParsedStatement({
      statement,
      bodyLines,
      stack,
      patternCounts,
      semanticSignals,
      context,
      providedSymbols,
      referencedCalls
    });
  }

  lines.forEach((rawLine) => {
    const line = rawLine.trim();

    if (!line || line.startsWith("import ")) {
      return;
    }

    let match = line.match(/^class\s+([A-Za-z_]\w*)\s+extends\s+(?:StatefulWidget|StatelessWidget)\s*\{?$/);

    if (match) {
      currentViewName = match[1];
      insideStateClass = false;

      if (!stack.some((entry) => entry.type === "view")) {
        record(createUiViewStatement(currentViewName, getSemanticLabelForLine(profile, line)));
      }

      return;
    }

    match = line.match(/^class\s+_[A-Za-z_]\w*\s+extends\s+State<([A-Za-z_]\w*)>\s*\{?$/);

    if (match) {
      currentViewName = match[1];
      insideStateClass = true;
      return;
    }

    if (/^Widget\s+build\s*\(BuildContext\s+context\)\s*\{?/.test(line)) {
      insideBuild = true;

      if (!stack.some((entry) => entry.type === "view")) {
        record(createUiViewStatement(currentViewName || "FlutterView", getSemanticLabelForLine(profile, line)));
      }

      return;
    }

    if (insideStateClass && !insideBuild) {
      match = line.match(/^(?:final\s+|late\s+)?(?:bool|int|double|String|List<[^>]+>|Map<[^>]+>|var)\s+([A-Za-z_]\w*)\s*=\s*(.+);$/);

      if (match) {
        record(createUiStateStatement(match[1], match[2], getSemanticLabelForLine(profile, line)));
      }

      return;
    }

    if (!insideBuild) {
      return;
    }

    if (/^onPressed:\s*\(\)\s*\{/.test(line)) {
      insideButtonAction = true;
      return;
    }

    if (insideButtonAction) {
      if (/^\},?$/.test(line)) {
        insideButtonAction = false;
        return;
      }

      let actionStatement = null;
      const operator = findAssignmentOperator(line);

      if (operator) {
        const bindingName = extractBindingName(line.slice(0, operator.index), profile, true);
        const preferredType = operator.operator !== "=" && operator.operator !== ":="
          ? "assign"
          : hasExplicitDeclarationSignal(line, profile) || !context.knownSymbols.has(bindingName)
            ? "declare"
            : "assign";

        actionStatement =
          extractBindingStatement(line, profile, preferredType, getSemanticLabelForLine(profile, line)) ||
          extractBindingStatement(
            line,
            profile,
            preferredType === "declare" ? "assign" : "declare",
            getSemanticLabelForLine(profile, line)
          );
      }

      if (!actionStatement) {
        actionStatement = classifySemanticLine(line, profile, context);
      }

      if (actionStatement) {
        recordParsedStatement({
          statement: actionStatement,
          bodyLines,
          stack,
          patternCounts,
          semanticSignals,
          context,
          providedSymbols,
          referencedCalls
        });
      }

      return;
    }

    match = line.match(/^(?:[A-Za-z_]\w*:\s*)?(Scaffold|SafeArea|Padding|Container|Center|Column|Row|Stack|ListView(?:\.builder)?|SingleChildScrollView)\s*\($/);

    if (match) {
      const widgetKind = match[1].replace(".builder", "");
      record(createUiLayoutStatement(mapUiLayoutKind(widgetKind), getSemanticLabelForLine(profile, line)));
      return;
    }

    match = line.match(/^Text\s*\((.+)\),?$/);

    if (match) {
      record(createUiTextStatement(normalizeUiValue(match[1]), getSemanticLabelForLine(profile, line)));
      return;
    }

    match = line.match(/^(?:ElevatedButton|TextButton|FilledButton|OutlinedButton|IconButton)\s*\($/);

    if (match) {
      record(createUiButtonStatement("", getSemanticLabelForLine(profile, line)));
      return;
    }

    if (/^child:\s*Text\s*\((.+)\),?$/.test(line)) {
      const labelMatch = line.match(/^child:\s*Text\s*\((.+)\),?$/);
      record(createUiTextStatement(normalizeUiValue(labelMatch[1]), getSemanticLabelForLine(profile, line)));
      return;
    }

    if (/^\),?$/.test(line)) {
      const top = stack[stack.length - 1];

      if (top && ["layout", "button"].includes(top.type)) {
        stack.pop();
        pushIndented(bodyLines, stack.length, closeBlock(top.type));
        return;
      }
    }

    if (/^}\)?;?$/.test(line) && stack[stack.length - 1]?.type === "view") {
      stack.pop();
      pushIndented(bodyLines, stack.length, closeBlock("view"));
      insideBuild = false;
    }
  });

  while (stack.length > 0) {
    const block = stack.pop();
    pushIndented(bodyLines, stack.length, closeBlock(block.type));
  }

  return finalizeStructuredParseResult({
    programName,
    bodyLines,
    patternCounts,
    semanticSignals,
    providedSymbols,
    referencedCalls
  });
}

function detectUiFramework(profile, sourceCode) {
  if (
    profile.id === "swift" &&
    (/import\s+SwiftUI\b/.test(sourceCode) || /:\s*View\s*\{/.test(sourceCode) || /body:\s*some\s+View/.test(sourceCode))
  ) {
    return "swiftui";
  }

  if (
    (profile.id === "javascript" || profile.id === "typescript") &&
    (/from\s+["']react["']/.test(sourceCode) || /useState\s*\(/.test(sourceCode) || /<[A-Za-z][^>]*>/.test(sourceCode))
  ) {
    return "react";
  }

  if (
    profile.id === "kotlin" &&
    (/@Composable\b/.test(sourceCode) || /mutableStateOf\s*\(/.test(sourceCode) || /LazyColumn\s*\{/.test(sourceCode))
  ) {
    return "compose";
  }

  if (
    profile.id === "dart" &&
    (/extends\s+StatelessWidget\b/.test(sourceCode) || /extends\s+StatefulWidget\b/.test(sourceCode) || /Widget\s+build\s*\(BuildContext\s+context\)/.test(sourceCode))
  ) {
    return "flutter";
  }

  return "";
}

function parseBraceLanguage(profile, sourceCode, sampleLabel, programNameOverride = "") {
  const bodyLines = [];
  const stack = [];
  const patternCounts = {};
  const semanticSignals = [];
  const context = {
    knownSymbols: new Set()
  };
  const providedSymbols = new Set();
  const referencedCalls = new Set();
  let pendingIfClose = false;
  const normalizedSource = sourceCode.replace(/\}\s*else/g, "}\nelse");
  const programName = deriveProgramName(
    profile,
    sourceCode,
    sampleLabel,
    programNameOverride
  );

  normalizedSource.split(/\r?\n/).forEach((rawLine) => {
    let line = rawLine.trim();

    if (!line || line.startsWith("//") || line.startsWith("#") || isDependencyDirective(line, profile)) {
      return;
    }

    while (line.startsWith("}")) {
      line = line.slice(1).trim();
      const closedBlock = stack.pop();

      if (!closedBlock) {
        continue;
      }

      if (closedBlock.type === "if") {
        pendingIfClose = true;
      } else {
        pushIndented(bodyLines, stack.length, closeBlock(closedBlock.type));
      }
    }

    if (!line) {
      return;
    }

    const statement = classifySemanticLine(line, profile, context);

    if (pendingIfClose && statement?.type !== "else") {
      pushIndented(bodyLines, stack.length, "END IF");
      pendingIfClose = false;
    }

    if (!statement) {
      return;
    }

    if (statement.type === "else" && pendingIfClose) {
      pushIndented(bodyLines, stack.length, "ELSE");
      stack.push({ type: "if" });
      pendingIfClose = false;
      semanticSignals.push(statement.semanticLabel);
      return;
    }

    patternCounts[statement.type] = (patternCounts[statement.type] || 0) + 1;
    pushIndented(bodyLines, stack.length, statement.pseudo);
    semanticSignals.push(statement.semanticLabel);
    applyStatementSymbols(statement, context);
    extractCallTargetsFromStatement(statement).forEach((callName) => referencedCalls.add(callName));

    if (statement.functionName) {
      providedSymbols.add(statement.functionName);
    }

    if (statement.opensBlock) {
      stack.push({ type: statement.type });
    }
  });

  if (pendingIfClose) {
    pushIndented(bodyLines, stack.length, "END IF");
  }

  while (stack.length > 0) {
    const block = stack.pop();
    pushIndented(bodyLines, stack.length, closeBlock(block.type));
  }

  return {
    programName,
    patternCounts,
    bodyLines,
    semanticSignals,
    providedSymbols: [...providedSymbols],
    referencedCalls: [...referencedCalls],
    pseudoCode: [`START PROGRAM ${programName}`, ...bodyLines, "END PROGRAM"].join("\n")
  };
}

function parseIndentLanguage(profile, sourceCode, sampleLabel, programNameOverride = "") {
  const bodyLines = [];
  const stack = [];
  const patternCounts = {};
  const semanticSignals = [];
  const context = {
    knownSymbols: new Set()
  };
  const providedSymbols = new Set();
  const referencedCalls = new Set();
  const programName = deriveProgramName(
    profile,
    sourceCode,
    sampleLabel,
    programNameOverride
  );

  sourceCode
    .replace(/\t/g, "    ")
    .split(/\r?\n/)
    .forEach((rawLine) => {
      const line = rawLine.trim();

      if (!line || line.startsWith("#") || line.startsWith("//") || isDependencyDirective(line, profile)) {
        return;
      }

      const indent = rawLine.match(/^ */)[0].length;
      const statement = classifySemanticLine(line, profile, context);

      if (statement?.type === "else") {
        while (stack.length > 0 && indent < stack[stack.length - 1].indent) {
          const closedBlock = stack.pop();
          pushIndented(bodyLines, stack.length, closeBlock(closedBlock.type));
        }

        const topBlock = stack[stack.length - 1];

        if (topBlock?.type === "if" && topBlock.indent === indent) {
          pushIndented(bodyLines, stack.length - 1, "ELSE");
          semanticSignals.push(statement.semanticLabel);
          return;
        }
      }

      while (stack.length > 0 && indent <= stack[stack.length - 1].indent) {
        const closedBlock = stack.pop();
        pushIndented(bodyLines, stack.length, closeBlock(closedBlock.type));
      }

      if (!statement || statement.type === "else") {
        return;
      }

      patternCounts[statement.type] = (patternCounts[statement.type] || 0) + 1;
      pushIndented(bodyLines, stack.length, statement.pseudo);
      semanticSignals.push(statement.semanticLabel);
      applyStatementSymbols(statement, context);
      extractCallTargetsFromStatement(statement).forEach((callName) => referencedCalls.add(callName));

      if (statement.functionName) {
        providedSymbols.add(statement.functionName);
      }

      if (statement.opensBlock) {
        stack.push({ type: statement.type, indent });
      }
    });

  while (stack.length > 0) {
    const block = stack.pop();
    pushIndented(bodyLines, stack.length, closeBlock(block.type));
  }

  return {
    programName,
    patternCounts,
    bodyLines,
    semanticSignals,
    providedSymbols: [...providedSymbols],
    referencedCalls: [...referencedCalls],
    pseudoCode: [`START PROGRAM ${programName}`, ...bodyLines, "END PROGRAM"].join("\n")
  };
}

function analyzeProgramSource({ profile, sourceCode, sampleLabel, programNameOverride = "" }) {
  const uiFramework = detectUiFramework(profile, sourceCode);

  switch (uiFramework) {
    case "swiftui":
      return parseSwiftUiSource(profile, sourceCode, sampleLabel, programNameOverride);
    case "react":
      return parseReactUiSource(profile, sourceCode, sampleLabel, programNameOverride);
    case "compose":
      return parseComposeSource(profile, sourceCode, sampleLabel, programNameOverride);
    case "flutter":
      return parseFlutterUiSource(profile, sourceCode, sampleLabel, programNameOverride);
    default:
      break;
  }

  return profile.family === "indent"
    ? parseIndentLanguage(profile, sourceCode, sampleLabel, programNameOverride)
    : parseBraceLanguage(profile, sourceCode, sampleLabel, programNameOverride);
}

function parseVirtualFiles(sourceCode, languageId) {
  const lines = sourceCode.replace(/\r\n/g, "\n").split("\n");
  const files = [];
  let currentFile = null;

  lines.forEach((line) => {
    const match = line.match(/^[=-]{3,}\s*file:\s*(.+?)\s*[=-]*$/i);

    if (match) {
      if (currentFile) {
        currentFile.content = currentFile.lines.join("\n").trim();
        files.push(currentFile);
      }

      currentFile = {
        path: normalizePath(match[1].trim()),
        lines: [],
        content: ""
      };
      return;
    }

    if (currentFile) {
      currentFile.lines.push(line);
    }
  });

  if (currentFile) {
    currentFile.content = currentFile.lines.join("\n").trim();
    files.push(currentFile);
  }

  if (files.length === 0) {
    return [
      {
        path: `main.${getFileExtension(languageId)}`,
        content: sourceCode.trim()
      }
    ];
  }

  return files
    .filter((file) => file.content.trim())
    .map((file) => ({
      path: file.path || `file.${getFileExtension(languageId)}`,
      content: file.content
    }));
}

function resolveWorkspaceReference(reference, fromPath, filePaths) {
  const normalizedRef = reference.replace(/['"]/g, "").trim();
  const candidates = new Set();

  if (!normalizedRef) {
    return "";
  }

  if (normalizedRef.startsWith("./") || normalizedRef.startsWith("../")) {
    const baseDir = dirname(fromPath);
    const joined = normalizePath(`${baseDir}/${normalizedRef}`);

    candidates.add(joined);
    candidates.add(`${joined}.${getFileExtensionFromPaths(filePaths)}`);
    candidates.add(`${joined}/index.${getFileExtensionFromPaths(filePaths)}`);
  } else {
    candidates.add(normalizePath(normalizedRef));
    candidates.add(normalizedRef.replace(/\./g, "/"));
  }

  for (const candidate of candidates) {
    const exact = filePaths.find((path) => path === candidate);

    if (exact) {
      return exact;
    }

    const extensionless = candidate.replace(/\.[^.]+$/, "");
    const fuzzy = filePaths.find(
      (path) =>
        path.replace(/\.[^.]+$/, "") === extensionless ||
        basenameWithoutExtension(path) === basenameWithoutExtension(extensionless)
    );

    if (fuzzy) {
      return fuzzy;
    }
  }

  return "";
}

function getFileExtensionFromPaths(filePaths) {
  const match = filePaths[0]?.match(/\.([^.]+)$/);
  return match ? match[1] : "txt";
}

function extractImportEntries(languageId, sourceCode) {
  const references = [];
  const lines = sourceCode.split(/\r?\n/);

  lines.forEach((line) => {
    const trimmed = line.trim();
    let reference = "";
    let symbols = [];
    let match = null;

    if (languageId === "javascript" || languageId === "typescript") {
      match = trimmed.match(/^import\s+\{([^}]+)\}\s+from\s+["']([^"']+)["']/);

      if (match) {
        reference = match[2];
        symbols = match[1]
          .split(",")
          .map((entry) => entry.trim())
          .filter(Boolean)
          .map((entry) => entry.split(/\s+as\s+/i).pop().trim());
      } else {
        match = trimmed.match(/^import\s+\*\s+as\s+([A-Za-z_]\w*)\s+from\s+["']([^"']+)["']/);

        if (match) {
          reference = match[2];
          symbols = [match[1]];
        } else {
          match = trimmed.match(/^import\s+([A-Za-z_]\w*)\s+from\s+["']([^"']+)["']/);

          if (match) {
            reference = match[2];
            symbols = [match[1]];
          } else {
            match = trimmed.match(/^(?:const|let|var)\s+([A-Za-z_]\w*)\s*=\s*require\(\s*["']([^"']+)["']\s*\)/);

            if (match) {
              reference = match[2];
              symbols = [match[1]];
            }
          }
        }
      }
    } else if (languageId === "python") {
      match = trimmed.match(/^from\s+([A-Za-z0-9_\.]+)\s+import\s+(.+)$/);

      if (match) {
        reference = match[1];
        symbols = match[2]
          .split(",")
          .map((entry) => entry.trim())
          .filter(Boolean)
          .map((entry) => entry.split(/\s+as\s+/i).pop().trim());
      } else {
        match = trimmed.match(/^import\s+([A-Za-z0-9_\.]+)/);

        if (match) {
          reference = match[1];
          symbols = [match[1].split(".").pop()];
        }
      }
    } else if (languageId === "go") {
      match = trimmed.match(/^import\s+(?:([A-Za-z_]\w*)\s+)?"([^"]+)"/);

      if (match) {
        reference = match[2];
        symbols = [match[1] || reference.split("/").pop()];
      }
    } else if (languageId === "java" || languageId === "kotlin" || languageId === "scala") {
      match = trimmed.match(/^import\s+([A-Za-z0-9_\.]+)/);

      if (match) {
        reference = match[1];
        symbols = [match[1].split(".").pop()];
      }
    } else if (languageId === "rust") {
      match = trimmed.match(/^use\s+([A-Za-z0-9_:]+)/);

      if (match) {
        reference = match[1];
        symbols = [match[1].split("::").pop()];
      }
    } else if (languageId === "cpp") {
      match = trimmed.match(/^#include\s+"([^"]+)"/);

      if (match) {
        reference = match[1];
      }
    } else if (languageId === "php") {
      match = trimmed.match(/(?:require|include)(?:_once)?\s*(?:\(|\s+)["']([^"']+)["']/);

      if (match) {
        reference = match[1];
      }
    }

    if (reference) {
      references.push({
        reference,
        symbols: [...new Set(symbols.filter(Boolean))]
      });
    }
  });

  return references;
}

function isDependencyDirective(line, profile) {
  const trimmed = line.trim();

  return (
    /^import\b/.test(trimmed) ||
    /^from\s+[A-Za-z0-9_\.]+\s+import\b/.test(trimmed) ||
    /^using\b/.test(trimmed) ||
    /^use\b/.test(trimmed) ||
    /^package\b/.test(trimmed) ||
    /^#include\b/.test(trimmed) ||
    /^(?:require|include)(?:_once)?\b/.test(trimmed) ||
    (profile.id === "go" && trimmed === "import (")
  );
}

function inferMissingReferencePath(reference, fromPath, languageId) {
  const extension = getFileExtension(languageId);
  const cleanedReference = reference.replace(/['"]/g, "").trim();

  if (!cleanedReference) {
    return `external/module.${extension}`;
  }

  if (cleanedReference.startsWith("./") || cleanedReference.startsWith("../")) {
    const baseDir = dirname(fromPath);
    const joined = normalizePath(`${baseDir}/${cleanedReference}`);
    return /\.[^.]+$/.test(joined) ? joined : `${joined}.${extension}`;
  }

  if (/^[A-Za-z0-9_./-]+$/.test(cleanedReference) && cleanedReference.includes("/")) {
    return /\.[^.]+$/.test(cleanedReference)
      ? normalizePath(cleanedReference)
      : normalizePath(`${cleanedReference}.${extension}`);
  }

  const normalized = cleanedReference
    .replace(/::/g, "/")
    .replace(/\./g, "/");

  return normalizePath(`external/${normalized}.${extension}`);
}

function inferSyntheticExternalPath(callName, languageId) {
  return `external/${callName}.${getFileExtension(languageId)}`;
}

function createMissingFileRecord(path) {
  return {
    path,
    provides: new Set(),
    expectedResponsibilities: new Set(),
    consumers: new Set(),
    dependsOn: new Set(),
    missing: true
  };
}

function inferFunctionExpectation(callName, consumerPath) {
  const humanName = titleCaseFromIdentifier(callName).toLowerCase();

  if (/^fetch|get|load|read/i.test(callName)) {
    return `Provide ${humanName} data needed by ${consumerPath}.`;
  }

  if (/^save|write|persist|store|update|sync/i.test(callName)) {
    return `Handle ${humanName} side effects requested by ${consumerPath}.`;
  }

  if (/^validate|check|verify/i.test(callName)) {
    return `Return validation or verification results required by ${consumerPath}.`;
  }

  if (/^create|build|compose|generate/i.test(callName)) {
    return `Construct the value or workflow required by ${consumerPath}.`;
  }

  return `Implement ${humanName} behavior expected by ${consumerPath}.`;
}

function topSemanticNeighbors(files) {
  const edges = [];

  for (let leftIndex = 0; leftIndex < files.length; leftIndex += 1) {
    for (let rightIndex = leftIndex + 1; rightIndex < files.length; rightIndex += 1) {
      const left = files[leftIndex];
      const right = files[rightIndex];
      const score = scoreSemanticAffinity(left.content, right.content);

      if (score >= 0.68) {
        edges.push({
          from: left.path,
          to: right.path,
          type: "semantic",
          detail: `semantic affinity ${score.toFixed(2)}`,
          score
        });
        edges.push({
          from: right.path,
          to: left.path,
          type: "semantic",
          detail: `semantic affinity ${score.toFixed(2)}`,
          score
        });
      }
    }
  }

  return edges;
}

function dedupeEdges(edges) {
  const seen = new Set();

  return edges.filter((edge) => {
    const key = `${edge.from}|${edge.to}|${edge.type}|${edge.detail}`;

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

function analyzeWorkspace({ profile, sourceCode, sampleLabel }) {
  const virtualFiles = parseVirtualFiles(sourceCode, profile.id);

  if (virtualFiles.length <= 1) {
    return null;
  }

  const analyses = virtualFiles.map((file) => ({
    ...file,
    analysis: analyzeProgramSource({
      profile,
      sourceCode: file.content,
      sampleLabel,
      programNameOverride: basenameWithoutExtension(file.path)
    }),
    importEntries: extractImportEntries(profile.id, file.content)
  }));
  const filePaths = analyses.map((entry) => entry.path);
  const symbolOwnerMap = new Map();
  const edges = [];
  const missingFileMap = new Map();

  analyses.forEach((entry) => {
    entry.analysis.providedSymbols.forEach((symbol) => {
      if (!symbolOwnerMap.has(symbol)) {
        symbolOwnerMap.set(symbol, entry.path);
      }
    });
  });

  analyses.forEach((entry) => {
    const unresolvedImportPaths = [];

    entry.importEntries.forEach((importEntry) => {
      const resolved = resolveWorkspaceReference(importEntry.reference, entry.path, filePaths);

      if (resolved && resolved !== entry.path) {
        edges.push({
          from: entry.path,
          to: resolved,
          type: "import",
          detail: importEntry.reference,
          score: 1
        });
      } else {
        const missingPath = inferMissingReferencePath(
          importEntry.reference,
          entry.path,
          profile.id
        );
        const record =
          missingFileMap.get(missingPath) || createMissingFileRecord(missingPath);

        record.consumers.add(entry.path);
        record.expectedResponsibilities.add(
          `Provide the module exports imported from ${importEntry.reference} for ${entry.path}.`
        );
        importEntry.symbols.forEach((symbol) => record.provides.add(symbol));
        missingFileMap.set(missingPath, record);
        unresolvedImportPaths.push(missingPath);

        edges.push({
          from: entry.path,
          to: missingPath,
          type: "missing-import",
          detail: importEntry.reference,
          score: 1
        });
      }
    });

    entry.analysis.referencedCalls.forEach((callName) => {
      const owner = symbolOwnerMap.get(callName);

      if (owner && owner !== entry.path) {
        edges.push({
          from: entry.path,
          to: owner,
          type: "call",
          detail: callName,
          score: 0.92
        });
      } else {
        let targetPath =
          unresolvedImportPaths.find((missingPath) =>
            missingFileMap.get(missingPath)?.provides.has(callName)
          ) || "";

        if (!targetPath && unresolvedImportPaths.length === 1) {
          targetPath = unresolvedImportPaths[0];
        }

        if (!targetPath) {
          targetPath = inferSyntheticExternalPath(callName, profile.id);
        }

        const record =
          missingFileMap.get(targetPath) || createMissingFileRecord(targetPath);

        record.consumers.add(entry.path);
        record.provides.add(callName);
        record.expectedResponsibilities.add(
          inferFunctionExpectation(callName, entry.path)
        );
        missingFileMap.set(targetPath, record);

        edges.push({
          from: entry.path,
          to: targetPath,
          type: "missing-call",
          detail: callName,
          score: 0.9
        });
      }
    });
  });

  const directEdgeKeys = new Set(edges.map((edge) => `${edge.from}|${edge.to}`));

  topSemanticNeighbors(analyses).forEach((edge) => {
    if (!directEdgeKeys.has(`${edge.from}|${edge.to}`)) {
      edges.push(edge);
    }
  });

  const dedupedEdges = dedupeEdges(edges);
  const patternCounts = {};
  const workspaceFiles = analyses.map((entry) => {
    Object.entries(entry.analysis.patternCounts).forEach(([key, value]) => {
      patternCounts[key] = (patternCounts[key] || 0) + value;
    });

    const dependencies = [
      ...new Set(
        dedupedEdges
          .filter((edge) => edge.from === entry.path)
          .map((edge) => edge.to)
      )
    ];

    return {
      path: entry.path,
      provides: entry.analysis.providedSymbols,
      dependsOn: dependencies,
      expectedResponsibilities: [],
      missing: false
    };
  });
  const missingFiles = [...missingFileMap.values()].map((record) => ({
    path: record.path,
    provides: [...record.provides].sort(),
    dependsOn: [...record.dependsOn].sort(),
    expectedResponsibilities: [...record.expectedResponsibilities],
    missing: true
  }));

  const workspaceName = sampleLabel || `${profile.name} Workspace`;
  const lines = [`START WORKSPACE ${workspaceName}`];

  analyses.forEach((entry) => {
    const fileSummary = workspaceFiles.find((file) => file.path === entry.path);
    lines.push(`FILE ${entry.path}`);

    if (fileSummary?.provides.length) {
      lines.push(`  PROVIDES ${fileSummary.provides.join(", ")}`);
    }

    if (fileSummary?.dependsOn.length) {
      lines.push(`  DEPENDS ON ${fileSummary.dependsOn.join(", ")}`);
    }

    entry.analysis.bodyLines.forEach((bodyLine) => {
      lines.push(`  ${bodyLine}`);
    });

    lines.push("END FILE");
  });

  missingFiles.forEach((file) => {
    lines.push(`FILE ${file.path}`);
    lines.push("  MISSING FILE");

    if (file.provides.length) {
      lines.push(`  PROVIDES ${file.provides.join(", ")}`);
    }

    file.expectedResponsibilities.forEach((expectation) => {
      lines.push(`  EXPECTS ${expectation}`);
    });

    file.provides.forEach((symbol) => {
      lines.push(`  DEFINE FUNCTION ${symbol}()`);
      lines.push("  END FUNCTION");
    });

    lines.push("END FILE");
  });

  lines.push("END WORKSPACE");

  return {
    pseudoCode: lines.join("\n"),
    patternCounts,
    semanticSignals: analyses.flatMap((entry) => entry.analysis.semanticSignals),
    workspaceFiles: [...workspaceFiles, ...missingFiles],
    dependencyInsights: dedupedEdges.map(
      (edge) =>
        `${edge.from} -> ${edge.to} via ${edge.type}${edge.detail ? ` (${edge.detail})` : ""}`
    ),
    workspaceMeta: {
      fileCount: analyses.length + missingFiles.length,
      edgeCount: dedupedEdges.length,
      providedSymbolCount: analyses.reduce(
        (total, entry) => total + entry.analysis.providedSymbols.length,
        0
      ) + missingFiles.reduce((total, file) => total + file.provides.length, 0)
    }
  };
}

export function learnFromCode({ languageId, sourceCode, sampleLabel }) {
  const profile = getLanguageProfile(languageId);

  if (!profile) {
    throw new Error(`Unknown language profile: ${languageId}`);
  }

  const safeSource = sourceCode.trim() || profile.samples[0]?.code || "";
  const workspaceResult = analyzeWorkspace({
    profile,
    sourceCode: safeSource,
    sampleLabel
  });

  if (workspaceResult) {
    const missingFileCount = workspaceResult.workspaceFiles.filter((file) => file.missing).length;

    return {
      pseudoCode: workspaceResult.pseudoCode,
      patternLabels: buildPatternLabels(workspaceResult.patternCounts),
      syntaxInsights: buildSyntaxInsights(
        profile,
        workspaceResult.patternCounts,
        workspaceResult.semanticSignals,
        workspaceResult.workspaceMeta
      ),
      notes: [
        `Normalized a ${workspaceResult.workspaceMeta.fileCount}-file ${profile.name} workspace into dependency-aware pseudo-code.`,
        "Construct recognition uses local vector analysis over language-specific syntax seeds instead of direct keyword lookup.",
        `Mapped ${workspaceResult.workspaceMeta.edgeCount} cross-file relation${workspaceResult.workspaceMeta.edgeCount === 1 ? "" : "s"} across imports, calls, and semantic affinity.`,
        ...(missingFileCount > 0
          ? [`Inferred ${missingFileCount} missing external file placeholder${missingFileCount === 1 ? "" : "s"} and described the expected functionality for each one.`]
          : []),
        buildLogicSummary(workspaceResult.patternCounts),
        "Workspace pseudo-code preserves file boundaries so the downstream generator can render bundle-oriented outputs."
      ],
      workspaceFiles: workspaceResult.workspaceFiles,
      dependencyInsights: workspaceResult.dependencyInsights
    };
  }

  const result = analyzeProgramSource({
    profile,
    sourceCode: safeSource,
    sampleLabel
  });

  return {
    pseudoCode: result.pseudoCode,
    patternLabels: buildPatternLabels(result.patternCounts),
    syntaxInsights: buildSyntaxInsights(profile, result.patternCounts, result.semanticSignals, {
      fileCount: 1,
      edgeCount: 0,
      providedSymbolCount: result.providedSymbols.length
    }),
    notes: [
      `Normalized ${profile.name} syntax into a portable pseudo-code workflow.`,
      "Construct recognition uses local vector analysis over language-specific syntax seeds instead of direct keyword lookup.",
      buildLogicSummary(result.patternCounts),
      `Captured ${Object.values(result.patternCounts).reduce((sum, count) => sum + count, 0)} reusable pattern instances across the sample.`,
      "The pseudo-code format remains constrained so the downstream generator can emit multiple target languages from one intermediate flow."
    ],
    workspaceFiles: [
      {
        path: `main.${getFileExtension(languageId)}`,
        provides: result.providedSymbols,
        dependsOn: []
      }
    ],
    dependencyInsights: []
  };
}
