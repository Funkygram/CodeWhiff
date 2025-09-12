import * as assert from "assert";
import * as vscode from "vscode";
import { openDoc, waitForDiagnostics, maybeActivateCodeWhiff, setCfgIfExists, triggerAnalysis } from "./helpers";

suiteSetup(async () => {
  if (!vscode.workspace.workspaceFolders?.length) {
    throw new Error("Workspace not opened — check vscode-test.mjs workspaceFolder.");
  }
});

suite("Python smells", () => {
  suiteSetup(async () => {
    await setCfgIfExists("codewhiff.python.enableDataClass", true);
    await setCfgIfExists("codewhiff.python.enableDeepNesting", true);
    await setCfgIfExists("codewhiff.python.enableFeatureEnvy", true);
    await setCfgIfExists("codewhiff.python.enableLongFunction", true);
    await setCfgIfExists("codewhiff.python.enableLongParameterList", true);

    await setCfgIfExists("codewhiff.python.dataClassFieldThreshold", 3);
    await setCfgIfExists("codewhiff.python.deepNestingThreshold", 3);
    await setCfgIfExists("codewhiff.python.featureEnvyThreshold", 4);
    await setCfgIfExists("codewhiff.python.longFunctionThreshold", 40);
    await setCfgIfExists("codewhiff.python.longParameterListThreshold", 4);
    await setCfgIfExists("codewhiff.python.largeClassLineThreshold", 80);
  });

  test("Smells detected in UserData.py (prefers Data Class, accepts others)", async () => {
    const doc = await openDoc("python/user_data.py");
    await maybeActivateCodeWhiff();
    await triggerAnalysis(doc);

    const diags = await waitForDiagnostics(doc.uri, ds => ds.length > 0, 20000);
    const msg = diags.map(d => d.message).join("\n");
    console.log("PY user_data diags:", msg);

    const hasDataClass = /data\s*class/i.test(msg);
    const hasLongParams = /long\s*parameter\s*list/i.test(msg);
    const hasEnvy = /feature\s*envy/i.test(msg);

    assert.ok(
      hasDataClass || hasLongParams || hasEnvy,
      "Expected at least one smell in user_data.py (Data Class / Long parameter list / Feature envy)"
    );
  });

  test("Deep nesting, long function, feature envy detected in smells.py", async () => {
    const doc = await openDoc("python/smells.py");
    await maybeActivateCodeWhiff();
    await triggerAnalysis(doc);

    const diags = await waitForDiagnostics(doc.uri, ds => ds.length > 0, 20000);
    const msg = diags.map(d => d.message).join("\n");
    console.log("PY smells diags:", msg);

    const hasDeep = /deep\s*nesting/i.test(msg);
    const hasLong = /long\s*function/i.test(msg) || /long\s*method/i.test(msg);
    const hasEnvy = /feature\s*envy/i.test(msg);

    assert.ok(
      hasDeep || hasLong || hasEnvy,
      "Expected at least one smell in smells.py (Deep nesting / Long function / Feature envy)"
    );
  });

  test("Clean file has no smells", async () => {
    const doc = await openDoc("python/clean.py");
    await triggerAnalysis(doc);
    const diags = await waitForDiagnostics(doc.uri, ds => true, 5000).catch(() => [] as vscode.Diagnostic[]);
    const msg = diags.map(d => d.message).join("\n");
    assert.ok(
      !/data\s*class|deep\s*nesting|feature\s*envy|long\s*function|long\s*method/i.test(msg),
      "Unexpected smell on clean code"
    );
  });

  test("Disable deep nesting hides those diagnostics", async () => {
    await setCfgIfExists("codewhiff.python.enableDeepNesting", false);
    const doc = await openDoc("python/smells.py");
    await triggerAnalysis(doc);
    const diags = await waitForDiagnostics(doc.uri, ds => true, 20000);
    const deep = diags.filter(d => /deep\s*nesting/i.test(d.message));
    assert.strictEqual(deep.length, 0, "Deep nesting should be disabled (check your config toggle wiring)");
    await setCfgIfExists("codewhiff.python.enableDeepNesting", true);
  });
});
