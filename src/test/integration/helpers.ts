import * as vscode from "vscode";
import * as path from "node:path";

let CONFIG_ROOT: string | null = null;
let CONFIG_KEYS: Set<string> | null = null;
let LOGGED_KEYS = false;

console.log("[codewhiff-tests] helpers loaded v2");

function findExt() {
  return vscode.extensions.all.find(
    (e) =>
      /codewhiff/i.test(e.id) ||
      /codewhiff/i.test(e.packageJSON?.name ?? "") ||
      /codewhiff/i.test(e.packageJSON?.displayName ?? "")
  );
}

function extractConfigProperties(pkgJSON: any): Record<string, any> {
  const contrib = pkgJSON?.contributes?.configuration;
  const props: Record<string, any> = {};
  if (!contrib) return props;

  const addProps = (cfg: any) => {
    const p = cfg?.properties;
    if (p && typeof p === "object") {
      for (const k of Object.keys(p)) props[k] = p[k];
    }
  };

  if (Array.isArray(contrib)) contrib.forEach(addProps);
  else addProps(contrib);

  return props;
}

function detectConfigSchema() {
  if (CONFIG_KEYS && CONFIG_ROOT) return;
  const ext = findExt();
  const props = extractConfigProperties(ext?.packageJSON ?? {});
  const keys = Object.keys(props);

  CONFIG_KEYS = new Set(keys);

  const roots = Array.from(
    new Set(keys.map((k) => (k.includes(".") ? k.split(".")[0] : k)))
  );
  CONFIG_ROOT = roots.find((r) => /codewhiff/i.test(r)) ?? roots[0] ?? null;

  if (!LOGGED_KEYS) {
    LOGGED_KEYS = true;
    console.log("[codewhiff-tests] Detected config root:", CONFIG_ROOT);
    // console.log("[codewhiff-tests] Available config keys:", keys.sort());
  }
}

export async function openDoc(relPath: string): Promise<vscode.TextDocument> {
  const wf = vscode.workspace.workspaceFolders;
  if (!wf || !wf.length) {
    throw new Error(
      "No workspace is open. The test runner must open src/test-fixtures/workspace."
    );
  }
  const root = wf[0].uri.fsPath;
  const uri = vscode.Uri.file(path.join(root, relPath));
  const doc = await vscode.workspace.openTextDocument(uri);
  await vscode.window.showTextDocument(doc);
  return doc;
}

export async function waitForDiagnostics(
  uri: vscode.Uri,
  predicate: (ds: vscode.Diagnostic[]) => boolean,
  timeoutMs = 10000
): Promise<vscode.Diagnostic[]> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const ds = vscode.languages.getDiagnostics(uri);
    if (predicate(ds)) return ds;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("Timed out waiting for diagnostics");
}

export async function setCfgIfExists(key: string, value: any) {
  detectConfigSchema();

  if (!CONFIG_KEYS || CONFIG_KEYS.size === 0) {
    console.warn(
      "[codewhiff-tests] No configuration schema detected; skipping config updates."
    );
    return;
  }

  const maybeRoot = CONFIG_ROOT ?? key.split(".")[0];
  const isQualified = /^[^.]+\./.test(key) && CONFIG_KEYS.has(key);
  const fqKey = isQualified ? key : `${maybeRoot}.${key}`.replace(/^\.+/, "");

  if (!CONFIG_KEYS.has(fqKey)) {
    console.warn(`[codewhiff-tests] Skipping unknown config key: ${fqKey}`);
    return;
  }

  const section = fqKey.split(".")[0];
  const cfg = vscode.workspace.getConfiguration(section);
  const subKey = fqKey.slice(section.length + 1);

  try {
    await cfg.update(subKey, value, vscode.ConfigurationTarget.Workspace);
  } catch {
    await cfg.update(subKey, value, vscode.ConfigurationTarget.Global);
  }
}

export const setCfg = setCfgIfExists;

export async function maybeActivateCodeWhiff(): Promise<void> {
  const ext = findExt();
  if (ext && !ext.isActive) await ext.activate();
}

export async function triggerAnalysis(doc: vscode.TextDocument) {
  const editor = await vscode.window.showTextDocument(doc);
  await editor.edit((b) => b.insert(new vscode.Position(0, 0), " "));
  await doc.save();
  await editor.edit((b) =>
    b.delete(
      new vscode.Range(new vscode.Position(0, 0), new vscode.Position(0, 1))
    )
  );
  await doc.save();

  const maybeCommands = [
    "codewhiff.scanActiveDocument",
    "codewhiff.scanWorkspace",
    "codewhiff.rescan",
  ];
  for (const id of maybeCommands) {
    try {
      await vscode.commands.executeCommand(id);
    } catch {}
  }
  await new Promise((r) => setTimeout(r, 300));
}

export async function ensureJavaReady() {
  // Activate the Red Hat Java extension
  await vscode.extensions.getExtension("redhat.java")?.activate();

  // Refresh project model so it picks up java.project.sourcePaths
  // await vscode.commands.executeCommand("java.project.refresh");

  // tiny breather; LS posts "non-project" first, then real diags after indexing
  await new Promise((r) => setTimeout(r, 1000));
}
