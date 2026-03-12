# MinLang — VSCode Extension

Syntax highlighting, real-time error checking, and code snippets
for MinLang (`.minl` files).

---

## What it does

| Feature | Details |
|---|---|
| **Syntax highlighting** | Keywords, structs, functions, strings, f-strings, numbers, operators, built-ins — all in different colours |
| **Real-time diagnostics** | Red underlines with error messages, updated automatically while you type |
| **Line numbers in errors** | Errors show exactly which line is broken, matching MinLang v1.2 output |
| **Code snippets** | `fn`, `struct`, `if`, `lp`, `try`, `map` and more — press Tab to expand |
| **Run button** | ▷ button in the editor title bar runs the current file in the terminal |
| **Auto-indent** | Opening `{` increases indent; `}` decreases it |
| **Bracket matching** | `{}`, `[]`, `()`, `""` auto-close and highlight in pairs |

---

## Installation (step by step)

### Step 1 — Install Node.js (one time only)

The extension packaging tool requires Node.js.

1. Go to **https://nodejs.org**
2. Download and install the **LTS** version
3. Open a terminal and verify it worked:
   ```
   node --version
   ```
   You should see something like `v20.11.0`.

---

### Step 2 — Install the VSCE packaging tool (one time only)

In a terminal:

```bash
npm install -g @vscode/vsce
```

Verify:
```bash
vsce --version
```

---

### Step 3 — Place the extension folder

Take the `minlang-vscode` folder you downloaded and put it somewhere permanent
on your computer. For example:

- **Windows:** `C:\Users\YourName\minlang-vscode`
- **macOS / Linux:** `/home/yourname/minlang-vscode`

The folder must contain these files:
```
minlang-vscode/
├── extension.js
├── package.json
├── language-configuration.json
├── syntaxes/
│   └── minlang.tmLanguage.json
└── snippets/
    └── minlang.json
```

---

### Step 4 — Build the extension package

Open a terminal, navigate into the folder, and run:

```bash
cd path/to/minlang-vscode
vsce package
```

This creates a file called `minlang-1.2.0.vsix` inside the folder.

> **If vsce complains about a missing repository field**, just answer `y`
> when asked whether to continue anyway.

---

### Step 5 — Install the .vsix into VSCode

**Option A — from the command line:**
```bash
code --install-extension minlang-1.2.0.vsix
```

**Option B — from inside VSCode:**
1. Open VSCode
2. Press `Ctrl+Shift+X` (or `Cmd+Shift+X` on Mac) to open the Extensions panel
3. Click the `···` menu (three dots) at the top-right of the Extensions panel
4. Choose **"Install from VSIX…"**
5. Browse to `minlang-1.2.0.vsix` and click **Install**

---

### Step 6 — Reload VSCode

After installing, press **Ctrl+Shift+P** (or **Cmd+Shift+P**),
type `Reload Window`, and press Enter.

---

### Step 7 — Open a `.minl` file

Open any `.minl` file. You should immediately see colours in the code.

---

## Setting up error checking

For real-time error checking, the extension needs to know where
`minlang.py` is. It looks in these places automatically (in order):

1. The setting `minlang.interpreterPath` (if you set it manually)
2. The **same folder** as the `.minl` file you're editing
3. The **root of your workspace** (the folder you opened in VSCode)

**The easiest setup:** put `minlang.py` in the same folder as your `.minl` files.
Open that folder in VSCode (`File → Open Folder`). Error checking will work automatically.

**If minlang.py is somewhere else:**
1. Press `Ctrl+Shift+P` → type `MinLang: Select interpreter`
2. Browse to your `minlang.py` and confirm

Or set it manually:
1. Open Settings (`Ctrl+,`)
2. Search for `minlang`
3. Set **MinLang: Interpreter Path** to the full path of your `minlang.py`

---

## Using it

### Syntax highlighting
Just open any `.minl` file. Everything is coloured automatically.

If a file doesn't get highlighted, check the language indicator in the
bottom-right corner of VSCode. It should say **MinLang**. Click it and
select MinLang from the list if it shows something else.

### Error checking
Errors appear as **red underlines** while you type.
Hover over the underline to see the error message.
All errors also appear in the **Problems** panel (`Ctrl+Shift+M`).

Error checking runs automatically after you stop typing for ~0.6 seconds.

### Running a file
Click the **▷** button in the top-right of the editor,
or press `Ctrl+Shift+P` → `MinLang: Run current file`.

The file is run in the integrated terminal at the bottom of VSCode.

### Snippets
Type a snippet prefix and press **Tab** to expand:

| Type | Expands to |
|---|---|
| `fn` + Tab | Function definition |
| `struct` + Tab | Struct with `init` and `str` |
| `if` + Tab | If block |
| `ifel` + Tab | If / else block |
| `lp` + Tab | For loop with `rng` |
| `lpin` + Tab | For loop over a list |
| `wh` + Tab | While loop |
| `try` + Tab | Try / catch block |
| `map` + Tab | Map with inline function |
| `flt2` + Tab | Filter with inline function |
| `red` + Tab | Reduce with inline function |
| `ptf` + Tab | `ptl f"..."` |

After expanding, press **Tab** again to jump between the editable fields.

---

## Settings reference

Open Settings (`Ctrl+,`) and search for `minlang` to see all options:

| Setting | Default | Description |
|---|---|---|
| `minlang.pythonPath` | `py` | Python executable to use (`python` on some Windows setups) |
| `minlang.interpreterPath` | *(empty)* | Full path to `minlang.py`. Leave empty to auto-detect. |
| `minlang.enableDiagnostics` | `true` | Turn error checking on or off |
| `minlang.diagnosticsDelay` | `300` | Milliseconds to wait after typing before checking |

---

## Troubleshooting

**"No colours / highlighting in my file"**
→ Click the language indicator (bottom-right corner) and select **MinLang**.
→ Make sure the file extension is `.minl` (not `.minlang` or `.ml`).

**"No red underlines / errors not showing"**
→ The extension can't find `minlang.py`. See the "Setting up error checking" section above.
→ Check `minlang.pythonPath` — on Windows you may need `python` instead of `py`.

**"py is not recognised"** (Windows)
→ Set `minlang.pythonPath` to the full path of your Python executable,
  for example `C:\Python312\python.exe`.

**"`vsce package` fails"**
→ Make sure you ran `npm install -g @vscode/vsce` first.
→ Try running the terminal as Administrator (Windows) or with `sudo` (macOS/Linux).

**"The extension installed but nothing works after reload"**
→ Check the **Output** panel in VSCode (`View → Output`), select **MinLang** from
  the dropdown to see any error messages from the extension itself.
