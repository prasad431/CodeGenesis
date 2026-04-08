import { defaultConfiguration } from "../data/systemOptions.js";
import {
  defaultGenerationState,
  defaultLearningState
} from "../data/languageProfiles.js";

const STORAGE_KEY = "codegenesis-platform-state";

const initialState = {
  configuration: { ...defaultConfiguration },
  learning: { ...defaultLearningState },
  generation: { ...defaultGenerationState }
};

let state = loadInitialState();
const listeners = new Set();

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function canUseLocalStorage() {
  return (
    typeof window !== "undefined" &&
    typeof window.localStorage !== "undefined"
  );
}

function mergeState(savedState) {
  if (!savedState || typeof savedState !== "object") {
    return clone(initialState);
  }

  return {
    configuration: {
      ...initialState.configuration,
      ...(savedState.configuration || {})
    },
    learning: {
      ...initialState.learning,
      ...(savedState.learning || {})
    },
    generation: {
      ...initialState.generation,
      ...(savedState.generation || {})
    }
  };
}

function loadInitialState() {
  if (!canUseLocalStorage()) {
    return clone(initialState);
  }

  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);

    if (!rawValue) {
      return clone(initialState);
    }

    return mergeState(JSON.parse(rawValue));
  } catch (error) {
    console.warn("Unable to restore CodeGenesis state.", error);
    return clone(initialState);
  }
}

function persistState() {
  if (!canUseLocalStorage()) {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn("Unable to persist CodeGenesis state.", error);
  }
}

function notify() {
  persistState();

  const snapshot = getState();
  listeners.forEach((listener) => listener(snapshot));
}

export function getState() {
  return clone(state);
}

export function subscribe(listener) {
  listeners.add(listener);
  listener(getState());

  return () => {
    listeners.delete(listener);
  };
}

export function updateConfiguration(patch) {
  state = {
    ...state,
    configuration: {
      ...state.configuration,
      ...patch
    }
  };

  notify();
}

export function updateLearning(patch) {
  state = {
    ...state,
    learning: {
      ...state.learning,
      ...patch
    }
  };

  notify();
}

export function updateGeneration(patch) {
  state = {
    ...state,
    generation: {
      ...state.generation,
      ...patch
    }
  };

  notify();
}

export function clearPersistedState() {
  state = clone(initialState);

  if (canUseLocalStorage()) {
    window.localStorage.removeItem(STORAGE_KEY);
  }

  notify();
}
