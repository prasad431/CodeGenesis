import { languageConstructSeeds } from "../../data/languageConstructSeeds.js";

function normalizeCodeLine(line) {
  return line
    .trim()
    .replace(/"(?:\\.|[^"\\])*"/g, "<str>")
    .replace(/'(?:\\.|[^'\\])*'/g, "<str>")
    .replace(/\b\d+(?:\.\d+)?\b/g, "<num>")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function tokenize(line) {
  return normalizeCodeLine(line).match(
    /[a-z_]\w*|\+=|-=|\*=|\/=|===|!==|==|!=|<=|>=|:=|=>|->|<-|::|&&|\|\||[(){}\[\],.:;$=<>!\/]/g
  ) || [];
}

function addFeature(features, key, weight = 1) {
  features.set(key, (features.get(key) || 0) + weight);
}

function createCodeVector(line) {
  const features = new Map();
  const normalizedLine = normalizeCodeLine(line);
  const tokens = tokenize(line);

  tokens.forEach((token, index) => {
    addFeature(features, `tok:${token}`);

    if (index < tokens.length - 1) {
      addFeature(features, `bi:${token}_${tokens[index + 1]}`, 0.7);
    }
  });

  for (let index = 0; index < normalizedLine.length - 2; index += 1) {
    const trigram = normalizedLine.slice(index, index + 3);

    if (!/\s{2,}/.test(trigram)) {
      addFeature(features, `tri:${trigram}`, 0.18);
    }
  }

  addFeature(features, `shape:length:${Math.min(12, Math.ceil(normalizedLine.length / 8))}`);
  addFeature(features, `shape:paren:${(normalizedLine.match(/\(/g) || []).length}`);
  addFeature(features, `shape:brace:${(normalizedLine.match(/\{/g) || []).length}`);
  addFeature(features, `shape:semicolon:${normalizedLine.includes(";") ? 1 : 0}`);
  addFeature(features, `shape:colon:${normalizedLine.includes(":") ? 1 : 0}`);
  addFeature(features, `shape:dot:${normalizedLine.includes(".") ? 1 : 0}`);
  addFeature(features, `shape:dollar:${normalizedLine.includes("$") ? 1 : 0}`);

  return features;
}

function vectorMagnitude(vector) {
  let total = 0;

  vector.forEach((value) => {
    total += value * value;
  });

  return Math.sqrt(total);
}

function cosineSimilarity(left, right) {
  let dotProduct = 0;

  left.forEach((value, key) => {
    if (right.has(key)) {
      dotProduct += value * right.get(key);
    }
  });

  const magnitude = vectorMagnitude(left) * vectorMagnitude(right);

  if (!magnitude) {
    return 0;
  }

  return dotProduct / magnitude;
}

export function scoreSemanticAffinity(leftSource, rightSource) {
  return cosineSimilarity(createCodeVector(leftSource), createCodeVector(rightSource));
}

const vectorIndexCache = new Map();

function buildVectorIndex(languageId) {
  const seeds = languageConstructSeeds[languageId] || {};
  const entries = [];

  Object.entries(seeds).forEach(([constructType, examples]) => {
    examples.forEach((example, index) => {
      entries.push({
        id: `${languageId}:${constructType}:${index}`,
        constructType,
        example,
        vector: createCodeVector(example)
      });
    });
  });

  return entries;
}

function getVectorIndex(languageId) {
  if (!vectorIndexCache.has(languageId)) {
    vectorIndexCache.set(languageId, buildVectorIndex(languageId));
  }

  return vectorIndexCache.get(languageId);
}

export function rankSemanticConstructs(languageId, line, limit = 5) {
  const queryVector = createCodeVector(line);
  const rankedByType = new Map();

  getVectorIndex(languageId).forEach((entry) => {
    const score = cosineSimilarity(queryVector, entry.vector);
    const current = rankedByType.get(entry.constructType);

    if (!current || score > current.score) {
      rankedByType.set(entry.constructType, {
        type: entry.constructType,
        score,
        example: entry.example
      });
    }
  });

  return [...rankedByType.values()]
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);
}

export function getSemanticAnalysisLabel(candidates) {
  const top = candidates[0];

  if (!top) {
    return "No semantic construct match";
  }

  return `${top.type} (${top.score.toFixed(2)} similarity)`;
}
