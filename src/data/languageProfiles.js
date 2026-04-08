const braceControlPatterns = {
  ifPattern: /^if\s*\((.+)\)\s*\{?$/,
  elsePattern: /^else\s*\{?$/,
  whilePattern: /^while\s*\((.+)\)\s*\{?$/,
  returnPattern: /^return(?:\s+(.+))?;?$/,
  assignmentPattern: /^([A-Za-z_]\w*)\s*=\s*(.+);?$/,
  callPattern: /^([A-Za-z_][\w.:]*(?:\([^)]*\))+);?$/
};

function createProfile(profile) {
  return profile;
}

export const languageProfiles = [
  createProfile({
    id: "javascript",
    name: "JavaScript",
    tagline: "Web runtime",
    description: "Flexible for browser platforms, Node services, and developer tooling.",
    family: "brace",
    parameterStyle: "bare",
    versions: ["ES2023", "ES2020", "ES5"],
    syntaxGuide: {
      functions: "function name(args) { ... }",
      blocks: "Brace-delimited blocks with explicit opening and closing scope",
      loops: "for (const item of items) { ... }",
      output: "console.log(value)",
      typing: "Dynamic typing with lightweight declarations"
    },
    patterns: {
      ...braceControlPatterns,
      functionPatterns: [
        /^(?:async\s+)?function\s+([A-Za-z_]\w*)\(([^)]*)\)\s*\{?$/,
        /^(?:const|let|var)\s+([A-Za-z_]\w*)\s*=\s*\(([^)]*)\)\s*=>\s*\{?$/
      ],
      forEachPatterns: [
        /^for\s*\(\s*(?:const|let|var)\s+([A-Za-z_]\w*)\s+of\s+(.+)\)\s*\{?$/,
        /^(.+)\.forEach\(\s*\(?([A-Za-z_]\w*)\)?\s*=>\s*\{?$/
      ],
      printPattern: /^console\.log\((.+)\);?$/,
      declarationPattern: /^(?:const|let|var)\s+([A-Za-z_]\w*)\s*=\s*(.+);?$/
    },
    samples: [
      {
        id: "inventory-sync",
        label: "Inventory Sync Workflow",
        description: "Function, condition, return, declaration, and collection iteration.",
        code: `function syncInventory(items) {
  if (items.length === 0) {
    console.log("No items found");
    return;
  }

  for (const item of items) {
    console.log(item);
  }
}

const items = fetchInventory();
syncInventory(items);`
      },
      {
        id: "status-poller",
        label: "Status Poller",
        description: "While loop and state updates.",
        code: `function pollStatus(status) {
  while (status !== "ready") {
    console.log(status);
    status = fetchStatus();
  }

  return status;
}`
      },
      {
        id: "react-dashboard",
        label: "React Dashboard View",
        description: "Declarative UI with state, text, list rendering, and button interaction.",
        code: `import React, { useState } from "react";

function InventoryDashboard() {
  const [count, setCount] = useState(0);

  return (
    <section>
      <h1>Inventory Dashboard</h1>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      {["A", "B"].map((item) => (
        <p>{item}</p>
      ))}
    </section>
  );
}`
      }
    ]
  }),
  createProfile({
    id: "typescript",
    name: "TypeScript",
    tagline: "Typed web runtime",
    description: "Adds static typing on top of JavaScript for larger product surfaces and APIs.",
    family: "brace",
    parameterStyle: "colon-type",
    versions: ["5.5", "5.4", "5.0"],
    syntaxGuide: {
      functions: "function name(arg: Type): ReturnType { ... }",
      blocks: "Brace-delimited blocks with typed signatures",
      loops: "for (const item of items) { ... }",
      output: "console.log(value)",
      typing: "Static types with JavaScript-compatible runtime output"
    },
    patterns: {
      ...braceControlPatterns,
      functionPatterns: [
        /^(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_]\w*)\(([^)]*)\)\s*(?::\s*[\w<>\[\]\| ]+)?\s*\{?$/,
        /^(?:const|let|var)\s+([A-Za-z_]\w*)\s*=\s*\(([^)]*)\)\s*(?::\s*[\w<>\[\]\| ]+)?\s*=>\s*\{?$/
      ],
      forEachPatterns: [/^for\s*\(\s*(?:const|let|var)\s+([A-Za-z_]\w*)\s+of\s+(.+)\)\s*\{?$/],
      printPattern: /^console\.log\((.+)\);?$/,
      declarationPattern: /^(?:const|let|var)\s+([A-Za-z_]\w*)\s*(?::\s*[^=]+)?=\s*(.+);?$/
    },
    samples: [
      {
        id: "typed-inventory-sync",
        label: "Typed Inventory Sync",
        description: "Type-safe iteration and empty-state logic.",
        code: `function syncInventory(items: string[]): void {
  if (items.length === 0) {
    console.log("No items found");
    return;
  }

  for (const item of items) {
    console.log(item);
  }
}

const items: string[] = fetchInventory();
syncInventory(items);`
      },
      {
        id: "typed-status-poller",
        label: "Typed Status Poller",
        description: "Loop-driven status orchestration with return typing.",
        code: `function pollStatus(status: string): string {
  while (status !== "ready") {
    console.log(status);
    status = fetchStatus();
  }

  return status;
}`
      },
      {
        id: "tsx-dashboard",
        label: "TSX Dashboard View",
        description: "Typed React UI with state and inline interaction.",
        code: `import React, { useState } from "react";

function InventoryWorkspace(): JSX.Element {
  const [status, setStatus] = useState<string>("idle");

  return (
    <main>
      <h1>Inventory Workspace</h1>
      <button onClick={() => setStatus("ready")}>Mark Ready</button>
      <p>{status}</p>
    </main>
  );
}`
      }
    ]
  }),
  createProfile({
    id: "python",
    name: "Python",
    tagline: "Automation runtime",
    description: "Readable orchestration, scripting, and ML-adjacent backend workflows.",
    family: "indent",
    parameterStyle: "bare",
    versions: ["3.12", "3.10", "3.8"],
    syntaxGuide: {
      functions: "def name(args):",
      blocks: "Indentation drives scope instead of braces",
      loops: "for item in items:",
      output: "print(value)",
      typing: "Dynamic typing with optional hints"
    },
    patterns: {
      functionPatterns: [/^def\s+([A-Za-z_]\w*)\(([^)]*)\):$/],
      ifPattern: /^if\s+(.+):$/,
      elsePattern: /^else:$/,
      forEachPatterns: [/^for\s+([A-Za-z_]\w*)\s+in\s+(.+):$/],
      whilePattern: /^while\s+(.+):$/,
      returnPattern: /^return(?:\s+(.+))?$/,
      printPattern: /^print\((.+)\)$/,
      declarationPattern: /^([A-Za-z_]\w*)\s*=\s*(.+)$/,
      assignmentPattern: /^([A-Za-z_]\w*)\s*=\s*(.+)$/,
      callPattern: /^([A-Za-z_][\w.]*(?:\([^)]*\))+)$/
    },
    samples: [
      {
        id: "order-validator",
        label: "Order Validator",
        description: "Conditionals, iteration, and boolean return flow.",
        code: `def validate_order(order):
    if not order:
        print("Order is missing")
        return False

    for item in order:
        print(item)

    return True`
      },
      {
        id: "retry-loop",
        label: "Retry Loop",
        description: "Loop-driven orchestration in indentation-based syntax.",
        code: `def wait_for_signal(signal):
    while signal != "ready":
        print(signal)
        signal = fetch_signal()

    return signal`
      }
    ]
  }),
  createProfile({
    id: "java",
    name: "Java",
    tagline: "JVM backbone",
    description: "Typed foundation for scalable backend systems and enterprise platforms.",
    family: "brace",
    parameterStyle: "leading-type",
    versions: ["21", "17"],
    syntaxGuide: {
      functions: "static ReturnType name(Type arg) { ... }",
      blocks: "Brace-delimited statements within class methods",
      loops: "for (Type item : items) { ... }",
      output: "System.out.println(value);",
      typing: "Static typing with explicit classes and method signatures"
    },
    patterns: {
      ...braceControlPatterns,
      functionPatterns: [
        /^(?:public|private|protected)?\s*(?:static\s+)?(?:[\w<>\[\]]+\s+)+([A-Za-z_]\w*)\(([^)]*)\)\s*\{?$/
      ],
      forEachPatterns: [/^for\s*\(\s*(?:final\s+)?(?:[\w<>\[\]]+\s+)+([A-Za-z_]\w*)\s*:\s*(.+)\)\s*\{?$/],
      printPattern: /^System\.out\.println\((.+)\);?$/,
      declarationPattern: /^(?:final\s+)?(?:[\w<>\[\]]+\s+)+([A-Za-z_]\w*)\s*=\s*(.+);?$/
    },
    samples: [
      {
        id: "summary-publisher",
        label: "Summary Publisher",
        description: "Class-method style loop and empty-check flow.",
        code: `static void publishSummary(List<String> entries) {
  if (entries.isEmpty()) {
    System.out.println("Nothing to publish");
    return;
  }

  for (String entry : entries) {
    System.out.println(entry);
  }
}`
      },
      {
        id: "heartbeat-monitor",
        label: "Heartbeat Monitor",
        description: "While-driven Java orchestration.",
        code: `static String monitorStatus(String status) {
  while (status != "READY") {
    System.out.println(status);
    status = fetchStatus();
  }

  return status;
}`
      }
    ]
  }),
  createProfile({
    id: "csharp",
    name: "C#",
    tagline: ".NET stack",
    description: "Strong fit for business apps, platform tooling, and Microsoft ecosystems.",
    family: "brace",
    parameterStyle: "leading-type",
    versions: ["12", "10"],
    syntaxGuide: {
      functions: "static ReturnType Name(Type arg) { ... }",
      blocks: "Brace-based scope with static methods or top-level programs",
      loops: "foreach (var item in items) { ... }",
      output: "Console.WriteLine(value);",
      typing: "Static typing with concise var-based locals"
    },
    patterns: {
      ...braceControlPatterns,
      functionPatterns: [
        /^(?:public|private|protected)?\s*(?:static\s+)?(?:[\w<>\[\]?]+\s+)+([A-Za-z_]\w*)\(([^)]*)\)\s*\{?$/
      ],
      forEachPatterns: [/^foreach\s*\(\s*(?:var|[\w<>\[\]?]+)\s+([A-Za-z_]\w*)\s+in\s+(.+)\)\s*\{?$/],
      printPattern: /^Console\.WriteLine\((.+)\);?$/,
      declarationPattern: /^(?:var|[\w<>\[\]?]+)\s+([A-Za-z_]\w*)\s*=\s*(.+);?$/
    },
    samples: [
      {
        id: "report-runner",
        label: "Report Runner",
        description: "Iteration and output in C# syntax.",
        code: `static void RunReport(List<string> records) {
  if (records.Count == 0) {
    Console.WriteLine("No records found");
    return;
  }

  foreach (var record in records) {
    Console.WriteLine(record);
  }
}`
      },
      {
        id: "signal-watcher",
        label: "Signal Watcher",
        description: "While-based status watcher.",
        code: `static string WatchSignal(string signal) {
  while (signal != "Ready") {
    Console.WriteLine(signal);
    signal = FetchSignal();
  }

  return signal;
}`
      }
    ]
  }),
  createProfile({
    id: "go",
    name: "Go",
    tagline: "Cloud service runtime",
    description: "Excellent for concurrent services, API backends, and infrastructure tools.",
    family: "brace",
    parameterStyle: "trailing-type",
    versions: ["1.22", "1.21", "1.20"],
    syntaxGuide: {
      functions: "func name(arg Type) ReturnType { ... }",
      blocks: "Brace-based scope with compact declarations",
      loops: "for _, item := range items { ... }",
      output: "fmt.Println(value)",
      typing: "Static typing with lightweight syntax and type inference"
    },
    patterns: {
      ...braceControlPatterns,
      ifPattern: /^if\s+(.+?)\s*\{?$/,
      elsePattern: /^else\s*\{?$/,
      whilePattern: /^for\s+(.+?)\s*\{?$/,
      functionPatterns: [/^func\s+([A-Za-z_]\w*)\(([^)]*)\)\s*(?:\([^)]*\)|[\w\[\]\*]+)?\s*\{?$/],
      forEachPatterns: [/^for\s*(?:[A-Za-z_]\w*|_)\s*,\s*([A-Za-z_]\w*)\s*:=\s*range\s+(.+)\s*\{?$/],
      printPattern: /^fmt\.Println\((.+)\)$/,
      declarationPattern: /^(?:var\s+)?([A-Za-z_]\w*)\s*:=\s*(.+)$/
    },
    samples: [
      {
        id: "go-sync-workflow",
        label: "Sync Workflow",
        description: "Go-style range iteration and lightweight declarations.",
        code: `func syncInventory(items []string) {
  if len(items) == 0 {
    fmt.Println("No items found")
    return
  }

  for _, item := range items {
    fmt.Println(item)
  }
}

items := fetchInventory()
syncInventory(items)`
      },
      {
        id: "go-status-monitor",
        label: "Status Monitor",
        description: "Loop-driven orchestration in Go syntax.",
        code: `func pollStatus(status string) string {
  for status != "ready" {
    fmt.Println(status)
    status = fetchStatus()
  }

  return status
}`
      }
    ]
  }),
  createProfile({
    id: "kotlin",
    name: "Kotlin",
    tagline: "Modern JVM language",
    description: "Concise, strongly typed, and well suited for services and Android-adjacent tooling.",
    family: "brace",
    parameterStyle: "colon-type",
    versions: ["2.0", "1.9", "1.8"],
    syntaxGuide: {
      functions: "fun name(arg: Type): ReturnType { ... }",
      blocks: "Brace-based scope with expressive type inference",
      loops: "for (item in items) { ... }",
      output: "println(value)",
      typing: "Static typing with concise syntax and null-safety"
    },
    patterns: {
      ...braceControlPatterns,
      functionPatterns: [/^(?:suspend\s+)?fun\s+([A-Za-z_]\w*)\(([^)]*)\)\s*(?::\s*[\w<>\[\]\?\.]+)?\s*\{?$/],
      forEachPatterns: [/^for\s*\(\s*([A-Za-z_]\w*)\s+in\s+(.+)\)\s*\{?$/],
      printPattern: /^println\((.+)\)$/,
      declarationPattern: /^(?:val|var)\s+([A-Za-z_]\w*)\s*=\s*(.+)$/
    },
    samples: [
      {
        id: "kotlin-summary-publisher",
        label: "Summary Publisher",
        description: "Typed collection iteration and empty-check logic.",
        code: `fun publishSummary(entries: List<String>) {
  if (entries.isEmpty()) {
    println("Nothing to publish")
    return
  }

  for (entry in entries) {
    println(entry)
  }
}

val entries = fetchEntries()
publishSummary(entries)`
      },
      {
        id: "kotlin-status-monitor",
        label: "Status Monitor",
        description: "While-based coordination in Kotlin.",
        code: `fun monitorStatus(status: String): String {
  var currentStatus = status

  while (currentStatus != "READY") {
    println(currentStatus)
    currentStatus = fetchStatus()
  }

  return currentStatus
}`
      },
      {
        id: "compose-dashboard",
        label: "Compose Dashboard View",
        description: "Jetpack Compose layout, state, and button handling.",
        code: `@Composable
fun InventoryScreen() {
  var count by remember { mutableStateOf(0) }

  Column {
    Text("Inventory Dashboard")
    Button(onClick = { count += 1 }) {
      Text("Increment")
    }
  }
}`
      }
    ]
  }),
  createProfile({
    id: "swift",
    name: "Swift",
    tagline: "Apple platform language",
    description: "Strong option for Apple ecosystem products and client-side application logic.",
    family: "brace",
    parameterStyle: "colon-type",
    versions: ["5.10", "5.9", "5.8"],
    syntaxGuide: {
      functions: "func name(arg: Type) -> ReturnType { ... }",
      blocks: "Brace-delimited blocks with expressive optionals and value semantics",
      loops: "for item in items { ... }",
      output: "print(value)",
      typing: "Static typing with modern language ergonomics"
    },
    patterns: {
      ...braceControlPatterns,
      ifPattern: /^if\s+(.+?)\s*\{?$/,
      elsePattern: /^else\s*\{?$/,
      whilePattern: /^while\s+(.+?)\s*\{?$/,
      functionPatterns: [/^func\s+([A-Za-z_]\w*)\(([^)]*)\)\s*(?:->\s*[\w<>\[\]\?\.]+)?\s*\{?$/],
      forEachPatterns: [/^for\s+([A-Za-z_]\w*)\s+in\s+(.+)\s*\{?$/],
      printPattern: /^print\((.+)\)$/,
      declarationPattern: /^(?:let|var)\s+([A-Za-z_]\w*)\s*=\s*(.+)$/
    },
    samples: [
      {
        id: "swift-summary-publisher",
        label: "Summary Publisher",
        description: "Apple-platform style iteration and empty-state handling.",
        code: `func publishSummary(entries: [String]) {
  if entries.isEmpty {
    print("Nothing to publish")
    return
  }

  for entry in entries {
    print(entry)
  }
}

let entries = fetchEntries()
publishSummary(entries)`
      },
      {
        id: "swift-status-monitor",
        label: "Status Monitor",
        description: "While-driven status coordination in Swift.",
        code: `func monitorStatus(status: String) -> String {
  var currentStatus = status

  while currentStatus != "ready" {
    print(currentStatus)
    currentStatus = fetchStatus()
  }

  return currentStatus
}`
      },
      {
        id: "swiftui-dashboard",
        label: "SwiftUI Dashboard View",
        description: "SwiftUI stateful view with stacked layout and button action.",
        code: `import SwiftUI

struct InventoryView: View {
  @State private var count = 0

  var body: some View {
    VStack {
      Text("Inventory Dashboard")
      Button("Increment") {
        count += 1
      }
    }
  }
}`
      }
    ]
  }),
  createProfile({
    id: "rust",
    name: "Rust",
    tagline: "Systems-safe runtime",
    description: "Memory-safe systems programming with strong concurrency and performance guarantees.",
    family: "brace",
    parameterStyle: "colon-type",
    versions: ["1.78", "1.76", "1.74"],
    syntaxGuide: {
      functions: "fn name(arg: Type) -> ReturnType { ... }",
      blocks: "Brace-based control flow with explicit ownership-aware syntax",
      loops: "for item in items { ... }",
      output: "println!(...)",
      typing: "Static typing with strong safety guarantees"
    },
    patterns: {
      ...braceControlPatterns,
      ifPattern: /^if\s+(.+?)\s*\{?$/,
      elsePattern: /^else\s*\{?$/,
      whilePattern: /^while\s+(.+?)\s*\{?$/,
      functionPatterns: [/^fn\s+([A-Za-z_]\w*)\(([^)]*)\)\s*(?:->\s*[\w<>\[\]\?\.]+)?\s*\{?$/],
      forEachPatterns: [/^for\s+([A-Za-z_]\w*)\s+in\s+(.+)\s*\{?$/],
      printPattern: /^println!\((?:"[^"]*"\s*,\s*)?(.+)\);?$/,
      declarationPattern: /^let\s+(?:mut\s+)?([A-Za-z_]\w*)\s*=\s*(.+);?$/
    },
    samples: [
      {
        id: "rust-summary-publisher",
        label: "Summary Publisher",
        description: "Rust-style iteration with collection emptiness checks.",
        code: `fn publish_summary(entries: Vec<String>) {
  if entries.is_empty() {
    println!("Nothing to publish");
    return;
  }

  for entry in entries {
    println!("{}", entry);
  }
}`
      },
      {
        id: "rust-status-monitor",
        label: "Status Monitor",
        description: "Loop-driven state updates in Rust.",
        code: `fn monitor_status(status: String) -> String {
  let mut current_status = status;

  while current_status != "ready" {
    println!("{}", current_status);
    current_status = fetch_status();
  }

  return current_status;
}`
      }
    ]
  }),
  createProfile({
    id: "cpp",
    name: "C++",
    tagline: "Native systems language",
    description: "Suitable for performance-sensitive runtimes and native application layers.",
    family: "brace",
    parameterStyle: "leading-type",
    versions: ["C++20", "C++17", "C++14"],
    syntaxGuide: {
      functions: "ReturnType name(Type arg) { ... }",
      blocks: "Brace-based control flow with explicit types and STL containers",
      loops: "for (const auto& item : items) { ... }",
      output: "std::cout << value << std::endl;",
      typing: "Static typing with low-level control and generic abstractions"
    },
    patterns: {
      ...braceControlPatterns,
      functionPatterns: [/^(?:inline\s+|static\s+|constexpr\s+)*(?:[\w:<>\*&]+\s+)+([A-Za-z_]\w*)\(([^)]*)\)\s*\{?$/],
      forEachPatterns: [/^for\s*\(\s*(?:const\s+)?(?:auto(?:\s*&)?|[\w:<>\*&]+\s+)+([A-Za-z_]\w*)\s*:\s*(.+)\)\s*\{?$/],
      printPattern: /^std::cout\s*<<\s*(.+?)\s*<<\s*std::endl;?$/,
      declarationPattern: /^(?:const\s+)?(?:auto|[\w:<>\*&]+\s+)+([A-Za-z_]\w*)\s*=\s*(.+);?$/
    },
    samples: [
      {
        id: "cpp-summary-publisher",
        label: "Summary Publisher",
        description: "Native collection iteration and output flow.",
        code: `void publishSummary(const std::vector<std::string>& entries) {
  if (entries.empty()) {
    std::cout << "Nothing to publish" << std::endl;
    return;
  }

  for (const auto& entry : entries) {
    std::cout << entry << std::endl;
  }
}`
      },
      {
        id: "cpp-status-monitor",
        label: "Status Monitor",
        description: "Loop-based status watcher in C++.",
        code: `std::string monitorStatus(std::string status) {
  while (status != "ready") {
    std::cout << status << std::endl;
    status = fetchStatus();
  }

  return status;
}`
      }
    ]
  }),
  createProfile({
    id: "dart",
    name: "Dart",
    tagline: "UI and client runtime",
    description: "Good fit for Flutter-based products and typed client application logic.",
    family: "brace",
    parameterStyle: "leading-type",
    versions: ["3.4", "3.3", "3.0"],
    syntaxGuide: {
      functions: "void name(Type arg) { ... }",
      blocks: "Brace-delimited blocks with sound null-safe typing",
      loops: "for (final item in items) { ... }",
      output: "print(value);",
      typing: "Static typing with approachable syntax and strong tooling"
    },
    patterns: {
      ...braceControlPatterns,
      functionPatterns: [/^(?:[\w<>\[\]\?]+\s+)+([A-Za-z_]\w*)\(([^)]*)\)\s*\{?$/],
      forEachPatterns: [/^for\s*\(\s*(?:final|var)\s+([A-Za-z_]\w*)\s+in\s+(.+)\)\s*\{?$/],
      printPattern: /^print\((.+)\);?$/,
      declarationPattern: /^(?:final|var|[\w<>\[\]\?]+\s+)+([A-Za-z_]\w*)\s*=\s*(.+);?$/
    },
    samples: [
      {
        id: "dart-summary-publisher",
        label: "Summary Publisher",
        description: "Typed iteration and empty-state flow in Dart.",
        code: `void publishSummary(List<String> entries) {
  if (entries.isEmpty) {
    print("Nothing to publish");
    return;
  }

  for (final entry in entries) {
    print(entry);
  }
}

final entries = fetchEntries();
publishSummary(entries);`
      },
      {
        id: "dart-status-monitor",
        label: "Status Monitor",
        description: "Loop-driven state updates in Dart.",
        code: `String monitorStatus(String status) {
  var currentStatus = status;

  while (currentStatus != "ready") {
    print(currentStatus);
    currentStatus = fetchStatus();
  }

  return currentStatus;
}`
      },
      {
        id: "flutter-dashboard",
        label: "Flutter Dashboard View",
        description: "Flutter widget tree with local state and button interaction.",
        code: `class InventoryView extends StatefulWidget {
  const InventoryView({super.key});

  @override
  State<InventoryView> createState() => _InventoryViewState();
}

class _InventoryViewState extends State<InventoryView> {
  int count = 0;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Column(
        children: [
          Text("Inventory Dashboard"),
          ElevatedButton(
            onPressed: () {
              count += 1;
            },
            child: Text("Increment"),
          ),
        ],
      ),
    );
  }
}`
      }
    ]
  }),
  createProfile({
    id: "scala",
    name: "Scala",
    tagline: "JVM functional-OO hybrid",
    description: "Useful for typed service platforms and data-heavy JVM systems.",
    family: "brace",
    parameterStyle: "colon-type",
    versions: ["3.4", "2.13", "2.12"],
    syntaxGuide: {
      functions: "def name(arg: Type): ReturnType = { ... }",
      blocks: "Brace-delimited blocks mixing object-oriented and functional styles",
      loops: "for (item <- items) { ... }",
      output: "println(value)",
      typing: "Static typing with expressive collection and functional features"
    },
    patterns: {
      ...braceControlPatterns,
      functionPatterns: [/^def\s+([A-Za-z_]\w*)\(([^)]*)\)\s*(?::\s*[\w<>\[\]\.]+)?\s*=\s*\{?$/],
      forEachPatterns: [/^for\s*\(\s*([A-Za-z_]\w*)\s*<-\s*(.+)\)\s*\{?$/],
      printPattern: /^println\((.+)\)$/,
      declarationPattern: /^(?:val|var)\s+([A-Za-z_]\w*)\s*=\s*(.+)$/
    },
    samples: [
      {
        id: "scala-summary-publisher",
        label: "Summary Publisher",
        description: "Scala collection iteration and empty-state handling.",
        code: `def publishSummary(entries: List[String]): Unit = {
  if (entries.isEmpty) {
    println("Nothing to publish")
    return
  }

  for (entry <- entries) {
    println(entry)
  }
}

val entries = fetchEntries()
publishSummary(entries)`
      },
      {
        id: "scala-status-monitor",
        label: "Status Monitor",
        description: "Loop-based coordination in Scala.",
        code: `def monitorStatus(status: String): String = {
  var currentStatus = status

  while (currentStatus != "READY") {
    println(currentStatus)
    currentStatus = fetchStatus()
  }

  currentStatus
}`
      }
    ]
  }),
  createProfile({
    id: "php",
    name: "PHP",
    tagline: "Server-rendered web runtime",
    description: "Still common for web applications, CMS platforms, and backend services.",
    family: "brace",
    parameterStyle: "sigil",
    versions: ["8.3", "8.2", "8.1"],
    syntaxGuide: {
      functions: "function name($arg) { ... }",
      blocks: "Brace-based syntax with sigil-prefixed variables",
      loops: "foreach ($items as $item) { ... }",
      output: "echo $value;",
      typing: "Dynamic typing with optional modern type hints"
    },
    patterns: {
      ...braceControlPatterns,
      functionPatterns: [/^function\s+([A-Za-z_]\w*)\(([^)]*)\)\s*\{?$/],
      forEachPatterns: [/^foreach\s*\(\s*\$([A-Za-z_]\w*)\s+as\s+\$([A-Za-z_]\w*)\)\s*\{?$/],
      printPattern: /^echo\s+(.+);?$/,
      declarationPattern: /^\$([A-Za-z_]\w*)\s*=\s*(.+);?$/,
      assignmentPattern: /^\$?([A-Za-z_]\w*)\s*=\s*(.+);?$/,
      callPattern: /^([A-Za-z_][\w:]*(?:\([^)]*\))+);?$/
    },
    samples: [
      {
        id: "php-summary-publisher",
        label: "Summary Publisher",
        description: "PHP iteration and empty-state handling.",
        code: `function publishSummary($entries) {
  if (count($entries) == 0) {
    echo "Nothing to publish";
    return;
  }

  foreach ($entries as $entry) {
    echo $entry;
  }
}

$entries = fetchEntries();
publishSummary($entries);`
      },
      {
        id: "php-status-monitor",
        label: "Status Monitor",
        description: "Loop-driven PHP status watcher.",
        code: `function monitorStatus($status) {
  while ($status != "ready") {
    echo $status;
    $status = fetchStatus();
  }

  return $status;
}`
      }
    ]
  })
];

export const defaultLearningState = {
  sourceLanguageId: "javascript",
  sourceLanguageVersion: "ES2023",
  sampleId: "inventory-sync",
  sourceCode: "",
  pseudoCode: "",
  detectedPatterns: [],
  syntaxInsights: [],
  notes: [],
  workspaceFiles: [],
  dependencyInsights: []
};

export const defaultGenerationState = {
  targetLanguageId: "javascript",
  targetLanguageVersion: "ES2023",
  pseudoCode: "",
  generatedCode: "",
  rationale: [],
  warnings: []
};

export function getLanguageProfile(languageId) {
  return languageProfiles.find((profile) => profile.id === languageId);
}
