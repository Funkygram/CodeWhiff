// import { defineConfig } from '@vscode/test-cli';

// export default defineConfig({
//   // Load TypeScript tests directly via ts-node
//   mocha: {
//     require: ['ts-node/register', './test/integration/helpers.ts'],
//     timeout: 60000
//   },
//   // Glob for your test files (TypeScript)
//   files: 'test/integration/**/*.test.ts',

//   // Use 'stable' VS Code by default (can be 'insiders')
//   version: 'stable',

//   // The root of your extension under test; when you copy this folder into your repo,
//   // set this to the repo root. Here we assume tests live in "src/".
//   extensionDevelopmentPath: new URL('.', import.meta.url).pathname.replace(/\/src\/.*/, ''),

//   // Sample workspace to open in the Extension Host
//   workspaceFolder: new URL('./test-fixtures/workspace', import.meta.url).pathname,

//   // Ensure popular language extensions are installed for compatibility tests
//   installExtensions: ['redhat.java', 'ms-python.python']
// });

// import { defineConfig } from "@vscode/test-cli";
// import { fileURLToPath } from "node:url";
// import path from "node:path";

// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);
// const workspaceFolder = path.join(__dirname, "test-fixtures", "workspace");
// const extensionDevelopmentPath = process.cwd(); // repo root

// export default defineConfig({
//   version: "stable",
//   files: "src/test/integration/**/*.test.ts",
//   mocha: { require: ["ts-node/register"], timeout: 60000 },
//   workspaceFolder,
//   extensionDevelopmentPath,
//   installExtensions: ["redhat.java", "ms-python.python"],
// });
// vscode-test.mjs (repo root)
import { defineConfig } from "@vscode/test-cli";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Your fixtures live under src/test-fixtures/workspace
const workspaceFolder = path.resolve(
  __dirname,
  "src",
  "test-fixtures",
  "workspace"
);

// Run extension from the repo root (where package.json is)
const extensionDevelopmentPath = process.cwd();

export default defineConfig({
  version: "stable",

  // Your test files are under src/test/integration/**/*.test.ts
  files: "src/test/integration/**/*.test.ts",

  // Mocha config: load ts-node to run TS tests directly
  mocha: {
    require: ["ts-node/register"],
    timeout: 60000,
  },

  // Open the sample workspace so workspace settings & fs paths work
  workspaceFolder,

  // Where your extension under test lives
  extensionDevelopmentPath,

  // Optional: install language extensions so compat tests can run
  // (If Marketplace is blocked/offline, your compat tests should soft-skip)
  installExtensions: ["redhat.java", "ms-python.python"],
});
