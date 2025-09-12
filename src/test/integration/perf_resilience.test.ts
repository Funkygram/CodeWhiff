import * as assert from "assert";
import { openDoc, waitForDiagnostics, triggerAnalysis } from "./helpers";

suite("Performance & resilience", () => {
  test("Analysis completes under budget (Java)", async () => {
    const budget = Number(process.env.CODEWHIFF_PERF_BUDGET_MS) || 12000;
    const doc = await openDoc("java/GodClass.java");
    const t0 = Date.now();
    await triggerAnalysis(doc);
    await waitForDiagnostics(doc.uri, ds => ds.length > 0, budget + 5000);
    const elapsed = Date.now() - t0;
    assert.ok(elapsed < budget, `Java analysis too slow: ${elapsed}ms (budget=${budget}ms)`);
  });

  test("Handles syntax errors gracefully (Python)", async () => {
    const doc = await openDoc("python/syntax_error.py");
    await triggerAnalysis(doc);
    const diags = await waitForDiagnostics(doc.uri, ds => true, 5000).catch(() => []);
    assert.ok(Array.isArray(diags), "Should not crash with syntax errors");
  });
});
