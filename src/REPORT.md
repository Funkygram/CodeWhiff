# CodeWhiff – Test Suites & Report

This package contains **integration tests** for your VS Code extension that detects code smells in **Java** and **Python** using AST parsing. It also includes fixtures that deliberately trigger each smell, config toggles/threshold tests, performance checks, and **compatibility tests** alongside the popular `redhat.java` and `ms-python.python` extensions.

## What’s Included

- **Fixtures** (under `test-fixtures/workspace/`):

  - `java/UserData.java` → Data Class (many fields + getters/setters)
  - `java/GodClass.java` → God/Large Class, Deep Nesting, Long Method, Long Parameter List, Feature Envy
  - `java/Clean.java` → Small clean class (no smells)
  - `python/user_data.py` → Data Class
  - `python/smells.py` → Deep Nesting, Long Method, Feature Envy
  - `python/clean.py` → Clean file (no smells)

- **Tests** (under `test/integration/`):

  - `javaSmells.test.ts` – verifies Java smell detections, config thresholds, and disabling individual smells.
  - `pythonSmells.test.ts` – verifies Python smell detections and toggles.
  - `perf_resilience.test.ts` – checks runtime budget and graceful handling of syntax errors.
  - `compatibility.test.ts` – opens files while `redhat.java` and `ms-python.python` are installed to ensure no conflicts.

- **Harness**:
  - `test/run-integration.ts` uses `@vscode/test-electron` to launch the Extension Host with the tests.
  - `test/integration/helpers.ts` provides utilities for opening docs, waiting for diagnostics, and setting workspace configs.

## Assumptions & Mapping

The tests assert on diagnostic **messages** using keywords such as:

- `Data class`, `God class`, `Large class`, `Long parameter list`, `Long method`, `Deep nesting`, `Feature envy`

These match the phrases commonly used by your detectors (based on your code structure). If your exact strings differ, update the regexes used in the tests.

They also assume configuration keys like:

- `codewhiff.java.enableDataClass`, `codewhiff.java.dataClassFieldThreshold`, `codewhiff.java.featureEnvyThreshold`, etc.
- `codewhiff.python.enableDeepNesting`, `codewhiff.python.longMethodLineThreshold`, etc.

> If your configuration section is **not** `codewhiff`, adjust `setCfg()` calls accordingly.

## How to Run

1. Add the following dev dependencies to your extension repo:

```bash
npm i -D typescript ts-node mocha @types/mocha @vscode/test-electron @vscode/test-cli
```

2. Copy the `src` folder into the **root** of your extension repo.

3. Add scripts to your `package.json`:

```json
{
  "scripts": {
    "test:integration": "mocha --config mocha.integration.json -r ts-node/register "test/integration/**/*.test.ts" --exit && ts-node test/run-integration.ts",
    "test": "ts-node test/run-integration.ts"
  }
}
```

4. Run:

```bash
npm run test
```

This uses the **VS Code Test CLI** to drive `@vscode/test-electron` under the hood and will also install `redhat.java` and `ms-python.python` into the test instance to validate compatibility.

## What’s Being Verified (Use Cases)

- **Data Class** detection in Java & Python (many fields, accessor-heavy).
- **God/Large Class** detection (many methods / complexity).
- **Long Method** detection (line-count threshold).
- **Long Parameter List** detection (argument-count threshold).
- **Deep Nesting** detection (nesting depth threshold).
- **Feature Envy** detection (excessive external member/method access).
- **False positives are minimized** on small clean files.
- **Configuration toggles** disable specific smells.
- **Thresholds** can be lowered/raised from tests and affect results.
- **Performance budget** (example: Java analysis under 3s for a big file on CI).
- **Resilience** to syntax errors (no crashes).
- **Co-existence** with major Java/Python extensions.

## Interop Notes

- Tests don’t rely on diagnostic `source`, only on **message keywords**, to avoid flakiness from other extensions.
- If you set a specific `Diagnostic.code` for each smell (e.g., `LONG_METHOD`, `DATA_CLASS`), you can tighten the assertions accordingly.
- If you register commands (e.g., export/import settings), consider adding additional tests to execute those commands and verify side effects when you can share the exact command IDs.

## Gaps / TODOs

- **Exact command IDs** for any contributed commands (e.g., export/import settings) weren’t included in the provided snippet, so command-level tests are **omitted**. Add them by querying `vscode.commands.getCommands(true)` and executing your commands, then asserting the side effects.
- If your configuration root **isn’t** `codewhiff`, update `helpers.setCfg()` to match your section.
- If your diagnostic messages differ, update regexes in the assertions.

## Example CI (GitHub Actions)

```yaml
name: Test
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - run: npm ci
      - run: npm run test
        env:
          CI: true
```

## Results

When you run in CI, include the Mocha output as an artifact. You can also generate JUnit by swapping Mocha’s reporter (e.g., `--reporter mocha-junit-reporter`).

---

If you share your exact config keys and command IDs, I’ll tighten the assertions and add command-flow tests (e.g., export → clear config → import → values restored) in a follow-up.
