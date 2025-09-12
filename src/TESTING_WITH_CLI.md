# VS Code Extension Testing with @vscode/test-cli

The test setup has been rewritten to align with the official docs:

https://code.visualstudio.com/api/working-with-extensions/testing-extension

## Installation

```bash
npm install --save-dev @vscode/test-cli @vscode/test-electron mocha ts-node @types/mocha
```

## Running tests

Use the `vscode-test` CLI wrapper:

```bash
npx vscode-test --extensionDevelopmentPath=. --extensionTestsPath=./out/test/suite/index
```

For TypeScript, you can map it to your built test entry (after `tsc -p .`).

Or with `ts-node`, directly:

```bash
npx vscode-test --extensionDevelopmentPath=. --extensionTestsPath=./codewhiff-tests/test/suite/index.ts -r ts-node/register
```

## Project layout

```
codewhiff-tests/
  test-fixtures/workspace/...
  test/suite/
    index.ts
    javaSmells.test.ts
    pythonSmells.test.ts
    perf_resilience.test.ts
    compatibility.test.ts
    helpers.ts
```

## index.ts

This is the test entry point. It boots Mocha and loads all `*.test.ts` files:

```ts
import * as path from "node:path";
import * as Mocha from "mocha";
import * as glob from "glob";

export function run(): Promise<void> {
  // Create Mocha test instance
  const mocha = new Mocha({ ui: "bdd", color: true, timeout: 60000 });

  const testsRoot = path.resolve(__dirname);

  return new Promise((c, e) => {
    glob("**/**.test.js", { cwd: testsRoot }, (err, files) => {
      if (err) {
        return e(err);
      }

      // Add files to Mocha
      files.forEach(f => mocha.addFile(path.resolve(testsRoot, f)));

      try {
        mocha.run(failures => {
          if (failures > 0) {
            e(new Error(`${failures} tests failed.`));
          } else {
            c();
          }
        });
      } catch (err) {
        e(err);
      }
    });
  });
}
```

> When compiled, this becomes `out/test/suite/index.js`. The CLI expects the JS output.

## Running in package.json

```json
{
  "scripts": {
    "compile": "tsc -p .",
    "test": "npm run compile && npx vscode-test --extensionDevelopmentPath=. --extensionTestsPath=./out/test/suite/index.js --install-extension redhat.java --install-extension ms-python.python"
  }
}
```

This replaces the older `run-integration.ts` wrapper with the **@vscode/test-cli** command.

## Existing Suites

- `javaSmells.test.ts`, `pythonSmells.test.ts`, `perf_resilience.test.ts`, `compatibility.test.ts` stay the same.
- `helpers.ts` stays the same.
- Only difference is that they’re placed under `test/suite/` and compiled into JS (`out/test/suite/`).

## Notes

- With `@vscode/test-cli`, you don’t manually call `downloadAndUnzipVSCode` or `runTests`. The CLI does it for you.
- You can still install additional extensions (`--install-extension redhat.java`).

