export const systemOptions = {
  operatingSystems: [
    {
      id: "macos",
      name: "macOS",
      tagline: "Apple-native workflows",
      description: "Best for Xcode, Safari, and simulator-led validation paths.",
      versions: ["macOS Tahoe", "macOS Sonoma", "macOS Ventura"]
    },
    {
      id: "windows",
      name: "Windows",
      tagline: ".NET and desktop tooling",
      description: "Strong fit for enterprise workstations and Visual Studio-led development.",
      versions: ["Windows 11", "Windows 10"]
    },
    {
      id: "linux",
      name: "Linux",
      tagline: "Cloud-first parity",
      description: "Ideal for containerized backends, CI parity, and server-targeted builds.",
      versions: ["Ubuntu 24.04 LTS", "Fedora 40", "Debian 12"]
    }
  ],
  ides: [
    {
      id: "vscode",
      name: "Visual Studio Code",
      tagline: "Flexible editor",
      description: "Fast, lightweight setup for web platforms and multi-runtime tooling.",
      versions: ["1.88", "1.87", "1.86"],
      virtualDevices: [
        "Chrome Device Mode",
        "iPhone 15 Simulator",
        "Android 15 Emulator"
      ]
    },
    {
      id: "xcode",
      name: "Xcode",
      tagline: "Apple platform suite",
      description: "Best for iOS, macOS, and simulator-heavy product validation.",
      versions: ["16.0", "15.4", "15.2"],
      virtualDevices: ["iPhone 16 Pro Simulator", "iPad Pro Simulator", "visionOS Simulator"]
    },
    {
      id: "intellij",
      name: "IntelliJ IDEA",
      tagline: "JVM productivity",
      description: "Designed for deep backend work, refactoring, and typed service development.",
      versions: ["2024.1", "2023.3"],
      virtualDevices: ["Docker Compose Target", "JDK Sandbox", "Android Virtual Device"]
    },
    {
      id: "visualstudio",
      name: "Visual Studio",
      tagline: "Full-stack .NET IDE",
      description: "Optimized for C#, desktop applications, and enterprise solution management.",
      versions: ["2022", "2019"],
      virtualDevices: ["Windows Sandbox", "Android Emulator", "Local IIS Express"]
    }
  ],
  projectTypes: [
    "Web Platform",
    "API Service",
    "Developer Tooling",
    "Mobile Companion"
  ],
  architectures: [
    "Modular Monolith",
    "Hexagonal Core",
    "Service-Oriented",
    "Event-Driven"
  ],
  deploymentTargets: [
    "Local Browser Prototype",
    "Containerized Runtime",
    "Desktop Workstation",
    "Cloud Deployment"
  ],
  aiProviders: [
    {
      id: "openai",
      name: "OpenAI",
      tagline: "Frontier reasoning",
      description: "Strong fit for syntax understanding, logic summarization, and code-to-code transformation flows.",
      analysisModels: ["GPT-5.2", "GPT-4.1", "o4-mini"],
      embeddingModels: ["text-embedding-3-large", "text-embedding-3-small"]
    },
    {
      id: "anthropic",
      name: "Anthropic",
      tagline: "Long-context analysis",
      description: "Well suited for large code reviews, architectural reasoning, and governance-heavy engineering workflows.",
      analysisModels: ["Claude 3.7 Sonnet", "Claude 3.5 Sonnet", "Claude 3 Opus"],
      embeddingModels: ["Voyage Code 3", "Cohere Embed v3"]
    },
    {
      id: "google",
      name: "Google",
      tagline: "Multimodal reasoning",
      description: "Useful when platform teams want broad model coverage for code, docs, and UI artifacts together.",
      analysisModels: ["Gemini 2.5 Pro", "Gemini 2.0 Flash", "Gemini 1.5 Pro"],
      embeddingModels: ["text-embedding-004", "code-embedding-gecko"]
    },
    {
      id: "local",
      name: "Private / Local Models",
      tagline: "Data-resident inference",
      description: "For regulated environments where source code analysis and retrieval must stay inside the enterprise boundary.",
      analysisModels: ["Llama 3.1 70B", "Mistral Large", "DeepSeek Coder"],
      embeddingModels: ["nomic-embed-text", "bge-large-en", "e5-large-v2"]
    }
  ]
};

export const defaultConfiguration = {
  workflowMode: "standard",
  operatingSystemId: "macos",
  operatingSystemVersion: "macOS Tahoe",
  ideId: "vscode",
  ideVersion: "1.88",
  virtualDevice: "Chrome Device Mode",
  projectType: "Web Platform",
  architecture: "Modular Monolith",
  primaryLanguageId: "javascript",
  primaryLanguageVersion: "ES2023",
  deploymentTarget: "Local Browser Prototype",
  aiProviderId: "openai",
  analysisModel: "GPT-5.2",
  embeddingModel: "text-embedding-3-large",
  vectorDatabaseId: "pgvector",
  retrievalStrategy: "Hybrid syntax + semantic retrieval",
  intelligenceConfirmed: false
};

export const workflowModeCatalog = [
  {
    value: "standard",
    tagline: "Guided default",
    description: "Skip the intelligence setup page and use the managed reasoning profile behind the scenes."
  },
  {
    value: "advanced",
    tagline: "Expert controls",
    description: "Expose the dedicated intelligence stage so you can customize AI, embeddings, vector storage, and retrieval."
  }
];

export const projectTypeCatalog = [
  {
    value: "Web Platform",
    tagline: "Browser-first",
    description: "For workflow-heavy dashboards, portals, and interactive product surfaces."
  },
  {
    value: "API Service",
    tagline: "Service backbone",
    description: "For headless runtimes, orchestration layers, and backend-first generation."
  },
  {
    value: "Developer Tooling",
    tagline: "Internal productivity",
    description: "For CLIs, internal platforms, build tools, and engineering accelerators."
  },
  {
    value: "Mobile Companion",
    tagline: "Device-aware",
    description: "For mobile-adjacent experiences with simulator and runtime compatibility in mind."
  }
];

export const architectureCatalog = [
  {
    value: "Modular Monolith",
    tagline: "Pragmatic default",
    description: "Keeps domain boundaries clean without introducing early service complexity."
  },
  {
    value: "Hexagonal Core",
    tagline: "Ports and adapters",
    description: "Protects core business logic behind explicit interfaces and integrations."
  },
  {
    value: "Service-Oriented",
    tagline: "Distributed by design",
    description: "Good when teams or bounded contexts need independent deployment paths."
  },
  {
    value: "Event-Driven",
    tagline: "Async workflows",
    description: "Optimized for decoupled messaging, triggers, and stream-based coordination."
  }
];

export const deploymentTargetCatalog = [
  {
    value: "Local Browser Prototype",
    tagline: "Fastest validation loop",
    description: "Optimized for local testing, rapid UX iteration, and browser-based demos."
  },
  {
    value: "Containerized Runtime",
    tagline: "Portable environments",
    description: "Best for consistent local, CI, and production runtime parity."
  },
  {
    value: "Desktop Workstation",
    tagline: "Native productivity",
    description: "Targets desktop-oriented execution environments and workstation setups."
  },
  {
    value: "Cloud Deployment",
    tagline: "Production-ready posture",
    description: "Assumes managed infrastructure, scaling, and remote runtime operations."
  }
];

export const vectorDatabaseCatalog = [
  {
    id: "pgvector",
    name: "pgvector",
    tagline: "SQL-native retrieval",
    description: "A strong enterprise default when teams want vectors, metadata, and operational governance in PostgreSQL."
  },
  {
    id: "pinecone",
    name: "Pinecone",
    tagline: "Managed vector service",
    description: "Good for production-grade semantic search without operating database infrastructure directly."
  },
  {
    id: "qdrant",
    name: "Qdrant",
    tagline: "Filter-rich retrieval",
    description: "Well suited for code intelligence workflows that need payload filtering, ranking, and relevance tuning."
  },
  {
    id: "weaviate",
    name: "Weaviate",
    tagline: "Schema-aware knowledge",
    description: "Fits teams that want semantic retrieval paired with richer object modeling and search primitives."
  },
  {
    id: "milvus",
    name: "Milvus",
    tagline: "High-scale indexing",
    description: "Useful for larger engineering corpora where scale, ingestion throughput, and ANN tuning matter."
  },
  {
    id: "chroma",
    name: "Chroma",
    tagline: "Fast local prototyping",
    description: "A lightweight option for local experimentation, internal demos, and rapid semantic feature validation."
  }
];

export const retrievalStrategyCatalog = [
  {
    value: "Hybrid syntax + semantic retrieval",
    tagline: "Parser plus vectors",
    description: "Combine deterministic syntax parsing with embeddings so the platform can understand both structure and intent."
  },
  {
    value: "Function-level semantic chunking",
    tagline: "Code block indexing",
    description: "Chunk source by functions and major control-flow regions to improve retrieval around code logic and reusable patterns."
  },
  {
    value: "Architecture-aware knowledge graph",
    tagline: "Cross-file reasoning",
    description: "Link functions, modules, and generated pseudo-code into a richer graph that supports deeper system understanding."
  }
];

export function getOperatingSystem(operatingSystemId) {
  return systemOptions.operatingSystems.find((option) => option.id === operatingSystemId);
}

export function getIde(ideId) {
  return systemOptions.ides.find((option) => option.id === ideId);
}

export function getProjectTypeOption(projectType) {
  return projectTypeCatalog.find((option) => option.value === projectType);
}

export function getArchitectureOption(architecture) {
  return architectureCatalog.find((option) => option.value === architecture);
}

export function getDeploymentTargetOption(deploymentTarget) {
  return deploymentTargetCatalog.find((option) => option.value === deploymentTarget);
}

export function getAiProviderOption(aiProviderId) {
  return systemOptions.aiProviders.find((option) => option.id === aiProviderId);
}

export function getVectorDatabaseOption(vectorDatabaseId) {
  return vectorDatabaseCatalog.find((option) => option.id === vectorDatabaseId);
}

export function getRetrievalStrategyOption(retrievalStrategy) {
  return retrievalStrategyCatalog.find((option) => option.value === retrievalStrategy);
}
