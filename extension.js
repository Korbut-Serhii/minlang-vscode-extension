// MinLang VSCode Extension — v1.2
// Provides:
//   • Real-time diagnostics by running minlang.py on save / after typing
//   • "Run current file" command (opens integrated terminal)
//   • "Select interpreter" command

const vscode = require('vscode');
const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');

// ── State ─────────────────────────────────────────────────────────────────────

/** @type {vscode.DiagnosticCollection} */
let diagnosticCollection;

/** Timer handle for the debounced checker */
let debounceTimer = null;

// ── Activation ────────────────────────────────────────────────────────────────

/**
 * Called by VSCode when a .minl file is first opened.
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
    diagnosticCollection = vscode.languages.createDiagnosticCollection('minlang');
    context.subscriptions.push(diagnosticCollection);

    // Check the currently open file immediately on activation
    const active = vscode.window.activeTextEditor;
    if (active && active.document.languageId === 'minlang') {
        scheduleDiagnostics(active.document);
    }

    // Re-check whenever the user finishes typing (debounced)
    context.subscriptions.push(
        vscode.workspace.onDidChangeTextDocument(event => {
            if (event.document.languageId !== 'minlang') return;
            scheduleDiagnostics(event.document);
        })
    );

    // Re-check when switching tabs
    context.subscriptions.push(
        vscode.window.onDidChangeActiveTextEditor(editor => {
            if (editor && editor.document.languageId === 'minlang') {
                scheduleDiagnostics(editor.document);
            }
        })
    );

    // Clear diagnostics when a file is closed
    context.subscriptions.push(
        vscode.workspace.onDidCloseTextDocument(doc => {
            diagnosticCollection.delete(doc.uri);
        })
    );

    // Command: run the current .minl file in the integrated terminal
    context.subscriptions.push(
        vscode.commands.registerCommand('minlang.runFile', () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor || editor.document.languageId !== 'minlang') {
                vscode.window.showWarningMessage('MinLang: No active .minl file to run.');
                return;
            }
            editor.document.save().then(() => {
                const filePath   = editor.document.fileName;
                const cfg        = getConfig();
                const interp     = resolveInterpreter(filePath, cfg);
                const terminal   = vscode.window.createTerminal('MinLang');
                terminal.show();
                if (interp) {
                    terminal.sendText(`${cfg.pythonPath} "${interp}" "${filePath}"`);
                } else {
                    vscode.window.showErrorMessage(
                        'MinLang: Could not find minlang.py. ' +
                        'Set "minlang.interpreterPath" in Settings.'
                    );
                }
            });
        })
    );

    // Command: let the user browse to minlang.py
    context.subscriptions.push(
        vscode.commands.registerCommand('minlang.selectInterpreter', async () => {
            const uris = await vscode.window.showOpenDialog({
                canSelectMany: false,
                filters: { 'Python files': ['py'] },
                title: 'Select minlang.py'
            });
            if (uris && uris.length > 0) {
                const chosen = uris[0].fsPath;
                await vscode.workspace.getConfiguration('minlang')
                    .update('interpreterPath', chosen, vscode.ConfigurationTarget.Global);
                vscode.window.showInformationMessage(`MinLang interpreter set to: ${chosen}`);
            }
        })
    );
}

function deactivate() {
    if (diagnosticCollection) diagnosticCollection.dispose();
}

// ── Diagnostics ───────────────────────────────────────────────────────────────

/** Debounce: wait N ms after the last keystroke before running the checker */
function scheduleDiagnostics(document) {
    const cfg = getConfig();
    if (!cfg.enableDiagnostics) {
        diagnosticCollection.set(document.uri, []);
        return;
    }
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => runDiagnostics(document), cfg.diagnosticsDelay);
}

/**
 * Run minlang.py on the current document text and translate any
 * "[Error] [line N] message" output into VSCode Diagnostic objects.
 */
function runDiagnostics(document) {
    const cfg   = getConfig();
    const filePath = document.fileName;
    const interp   = resolveInterpreter(filePath, cfg);

    if (!interp) {
        // No interpreter found — silently clear diagnostics rather than spam warnings
        diagnosticCollection.set(document.uri, []);
        return;
    }

    // Write current (possibly unsaved) content to a temp file so we check
    // exactly what the user has typed, not just what's on disk.
    const os  = require('os');
    const tmp = path.join(os.tmpdir(), `_minlang_check_${Date.now()}.minl`);

    try {
        fs.writeFileSync(tmp, document.getText(), 'utf8');
    } catch (e) {
        return;
    }

    execFile(
        cfg.pythonPath,
        [interp, tmp],
        { timeout: 8000 },
        (error, stdout, stderr) => {
            // Always clean up the temp file
            try { fs.unlinkSync(tmp); } catch (_) {}

            const diagnostics = [];
            const output = (stderr || '') + (stdout || '');

            // Parse every line looking for  [Error] [line N] message
            // Also handles  [Error] message  without a line number
            for (const rawLine of output.split('\n')) {
                const d = parseErrorLine(rawLine, document);
                if (d) diagnostics.push(d);
            }

            diagnosticCollection.set(document.uri, diagnostics);
        }
    );
}

/**
 * Turn one line of minlang.py stderr into a VSCode Diagnostic.
 * Returns null if the line is not an error message.
 *
 * Formats we handle:
 *   [Error] [line 7] Variable 'x' is not defined
 *   [Error] [line 3] Unknown character: '@'
 *   [Error] Unclosed block — missing '}'      (no line number)
 */
function parseErrorLine(raw, document) {
    const trimmed = raw.trim();
    if (!trimmed.startsWith('[Error]')) return null;

    // Remove the [Error] prefix
    let msg = trimmed.slice('[Error]'.length).trim();

    let lineNumber = null; // 0-based for VSCode

    // Try to extract [line N]
    const lineMatch = msg.match(/^\[line\s+(\d+)\]\s*/);
    if (lineMatch) {
        lineNumber = parseInt(lineMatch[1], 10) - 1; // convert 1-based → 0-based
        msg = msg.slice(lineMatch[0].length);
    }

    // Clamp to valid range
    const lastLine = document.lineCount - 1;
    if (lineNumber === null || lineNumber < 0) lineNumber = 0;
    if (lineNumber > lastLine) lineNumber = lastLine;

    const lineText   = document.lineAt(lineNumber).text;
    const colStart   = lineText.search(/\S/); // first non-whitespace column
    const colEnd     = lineText.length;

    const range = new vscode.Range(
        new vscode.Position(lineNumber, Math.max(0, colStart)),
        new vscode.Position(lineNumber, colEnd)
    );

    return new vscode.Diagnostic(range, msg, vscode.DiagnosticSeverity.Error);
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getConfig() {
    const cfg = vscode.workspace.getConfiguration('minlang');
    return {
        pythonPath:        cfg.get('pythonPath',        'py'),
        interpreterPath:   cfg.get('interpreterPath',   ''),
        enableDiagnostics: cfg.get('enableDiagnostics', true),
        diagnosticsDelay:  cfg.get('diagnosticsDelay',  600),
    };
}

/**
 * Find minlang.py — try (in order):
 *   1. The path the user set in settings
 *   2. The same directory as the .minl file being edited
 *   3. The workspace root
 */
function resolveInterpreter(minlFilePath, cfg) {
    if (cfg.interpreterPath && fs.existsSync(cfg.interpreterPath)) {
        return cfg.interpreterPath;
    }

    const candidates = [];

    // Sibling of the .minl file
    if (minlFilePath) {
        candidates.push(path.join(path.dirname(minlFilePath), 'minlang.py'));
    }

    // Workspace root folders
    const folders = vscode.workspace.workspaceFolders || [];
    for (const folder of folders) {
        candidates.push(path.join(folder.uri.fsPath, 'minlang.py'));
    }

    for (const c of candidates) {
        if (fs.existsSync(c)) return c;
    }

    return null;
}

module.exports = { activate, deactivate };
