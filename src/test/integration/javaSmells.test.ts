import * as assert from "assert";
import * as vscode from "vscode";
import {
  openDoc,
  waitForDiagnostics,
  maybeActivateCodeWhiff,
  setCfgIfExists,
  triggerAnalysis,
  ensureJavaReady,
} from "./helpers";

suiteSetup(async () => {
  if (!vscode.workspace.workspaceFolders?.length) {
    throw new Error(
      "Workspace not opened — check vscode-test.mjs workspaceFolder."
    );
  }
});

suite("Java smells", () => {
  suiteSetup(async () => {
    await setCfgIfExists("codewhiff.java.enableDataClass", true);
    await setCfgIfExists("codewhiff.java.enableDeepNesting", true);
    await setCfgIfExists("codewhiff.java.enableFeatureEnvy", true);
    await setCfgIfExists("codewhiff.java.enableGodClass", true);
    await setCfgIfExists("codewhiff.java.enableLargeClass", true);
    await setCfgIfExists("codewhiff.java.enableLongMethod", true);
    await setCfgIfExists("codewhiff.java.enableLongParameterList", true);

    await setCfgIfExists("codewhiff.java.dataClassFieldThreshold", 3);
    await setCfgIfExists("codewhiff.java.deepNestingThreshold", 3);
    await setCfgIfExists("codewhiff.java.featureEnvyThreshold", 4);
    await setCfgIfExists("codewhiff.java.longMethodThreshold", 60);
    await setCfgIfExists("codewhiff.java.longParameterListThreshold", 6);
    await setCfgIfExists("codewhiff.java.largeClassLineThreshold", 100);
    await setCfgIfExists("codewhiff.java.godClassMemberThreshold", 8);
  });

  test("God/Large/Deep/(+ optionally Long method & Feature Envy) in GodClass.java", async () => {
    const doc = await openDoc("java/GodClass.java");
    await maybeActivateCodeWhiff();
    await triggerAnalysis(doc);

    const diags = await waitForDiagnostics(
      doc.uri,
      (ds) => ds.length > 0,
      20000
    );
    const msg = diags.map((d) => d.message).join("\n");
    console.log("JAVA godclass diags:", msg);

    const hasGod = /god\s*class/i.test(msg);
    const hasLarge = /large\s*class/i.test(msg);
    const hasDeep = /deep\s*nesting/i.test(msg);
    const hasLongMethod = /long\s*method/i.test(msg);
    const hasEnvy = /feature\s*envy/i.test(msg);

    assert.ok(hasGod || hasLarge, "Expected God or Large class diagnostic");
    assert.ok(hasDeep, "Expected Deep nesting diagnostic");

    if (!hasLongMethod)
      console.warn(
        "[tests] Long method not reported — consider lowering codewhiff.java.longMethodThreshold further."
      );
    if (!hasEnvy)
      console.warn(
        "[tests] Feature envy not reported — consider lowering codewhiff.java.featureEnvyThreshold."
      );
  });

  test("Clean class does not trigger smells (low false positives)", async () => {
    const doc = await openDoc("java/Clean.java");
    await triggerAnalysis(doc);
    const diags = await waitForDiagnostics(doc.uri, (ds) => true, 5000).catch(
      () => [] as vscode.Diagnostic[]
    );
    const msg = diags.map((d) => d.message).join("\n");
    assert.ok(
      !/data\s*class|god\s*class|large\s*class|deep\s*nesting|feature\s*envy|long\s*method/i.test(
        msg
      ),
      "Unexpected smell on clean code"
    );
  });

  test("Disabling a smell removes its diagnostics", async () => {
    await setCfgIfExists("codewhiff.java.enableFeatureEnvy", false);
    const doc = await openDoc("java/GodClass.java");
    await triggerAnalysis(doc);
    const diags = await waitForDiagnostics(doc.uri, (ds) => true, 20000);
    const envy = diags.filter((d) => /feature\s*envy/i.test(d.message));
    assert.strictEqual(envy.length, 0, "Feature envy should be disabled");
    await setCfgIfExists("codewhiff.java.enableFeatureEnvy", true);
  });

  // test("Smells detected in UserData.java (prefers Data Class, accepts others)", async () => {
  //   const doc = await openDoc("java/UserData.java");
  //   await maybeActivateCodeWhiff();
  //   const javaExt = vscode.extensions.getExtension("redhat.java");
  //   console.log({
  //     "===========================javaExt-------": javaExt,
  //   });

  //   if (!javaExt) {
  //     throw new Error(
  //       "redhat.java extension not installed in test environment"
  //     );
  //   }
  //   await javaExt.activate();

  //   await ensureJavaReady();
  //   await triggerAnalysis(doc);
  //   // console.log(
  //   //   "WS URI:",
  //   //   vscode.workspace.workspaceFolders?.map((f) => f.uri.fsPath)
  //   // );
  //   // console.log("UserData URI:", doc.uri);

  //   const diags = await waitForDiagnostics(
  //     doc.uri,
  //     (ds) => ds.length > 0,
  //     20000
  //   );
  //   const javaConf = vscode.workspace.getConfiguration("java");
  //   console.log(
  //     "java.project.sourcePaths =",
  //     javaConf.get("project.sourcePaths")
  //   );
  //   // console.log(
  //   //   "Extensions:",
  //   //   vscode.extensions.all.map((e) => e.id)
  //   // );

  //   console.log("JAVA diags:", JSON.stringify(diags));

  //   const msg = diags.map((d) => d.message).join("\n");
  //   console.log("JAVA user_data diags:", msg);

  //   const hasDataClass = /data\s*class/i.test(msg);
  //   const hasLarge = /large\s*class/i.test(msg);
  //   const hasDeep = /deep\s*nesting/i.test(msg);
  //   const hasLongParams = /long\s*parameter\s*list/i.test(msg);

  //   assert.ok(
  //     hasDataClass || hasLarge || hasDeep || hasLongParams,
  //     "Expected at least one smell in UserData.java (Data Class / Large class / Deep nesting / Long parameter list)"
  //   );
  // });
});
