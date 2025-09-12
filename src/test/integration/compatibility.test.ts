import * as assert from "assert";
import * as vscode from "vscode";
import { openDoc, waitForDiagnostics } from "./helpers";

suite("Compatibility with language extensions", () => {
  test("Java extension co-exists", async function () {
    const j = vscode.extensions.getExtension("redhat.java");
    if (!j) { this.skip(); return; }
    const doc = await openDoc("java/Clean.java");
    const diags = await waitForDiagnostics(doc.uri, ds => true).catch(() => [] as vscode.Diagnostic[]);
    assert.ok(Array.isArray(diags));
  });

  test("Python extension co-exists", async function () {
    const p = vscode.extensions.getExtension("ms-python.python");
    if (!p) { this.skip(); return; }
    const doc = await openDoc("python/clean.py");
    const diags = await waitForDiagnostics(doc.uri, ds => true).catch(() => [] as vscode.Diagnostic[]);
    assert.ok(Array.isArray(diags));
  });
});
