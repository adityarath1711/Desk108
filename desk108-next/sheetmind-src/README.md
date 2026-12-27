# SheetMind AI 0.3 development candidate

See the parent README and SECURITY-AUDIT.md for the updated build, checks, and limitations. This source includes targeted workbook security changes, compound interest rate and EMI requests, and CSP-hashed bundling. Run python3 desk108-next/sheetmind-src/build.py to assemble the current workspace at desk108-next/store-msix/App/Web/index.html. The following is original baseline documentation retained for feature context; version/build instructions are historical.

# SheetMind AI 0.1 — Offline preview

Part of the Mind application family, following MailMind AI.

## Run

1. Extract the package to a folder on your computer.
2. Open **SheetMind-AI-0.1.html** with an up-to-date browser (Chrome, Edge, or another browser that supports modern JavaScript, Web Storage, Canvas, Blob downloads and DecompressionStream).
3. The app runs locally from the file. Internet access, accounts, API keys, server setup and third-party AI integrations are not required.
4. Start from the sales workbook or choose File → New workbook.
5. Save a native .sheetmind workbook for reliable backups. The app attempts local browser storage, but it can be disabled or vary by browser and file location.

This is **portable browser-based software**, not a Windows EXE/MSI or signed native installation package. Do not change system security settings to run it.

## Try the assistant

Open the Interest calculator worksheet. Ask:
- Calculate simple interest using B2, B3 and B4 in B5
- Calculate compound interest using B2, B3 and B4 in B6
- Calculate interest rate using B2, B5 and B4 in B7

The first two interpret B3 as percentage points (8 means 8%) and B4 as years, with annual compounding. Review the preview and choose Apply action. Edit the principal in B2; formulas recalculate. With the original demo values, simple interest is ₹16,000 and compound interest is ₹16,640.

In Sales overview:
- Sum C2:C7 in C9
- Calculate GST at 18% on C2:C7 in G2:G7
- Create a bar chart from A1:C7
- Format C2:C7 as currency
- Highlight negative values in E2:E7

Ask “How do I save a workbook?”, “How do I make a chart?” or “What can you do?” for local product help.
The assistant is a domain-specific, curated intent interpreter with built-in help. It is not a pretrained general-purpose LLM, does not learn or train on customer data, and only supports a known set of actions. Unsupported requests are rejected instead of inventing actions. The deterministic formula engine handles math; the assistant creates formulas and typed operation plans which the user reviews before applying.

## Core features

- Editable grid, cell ranges, multiple worksheets, cross-sheet references, keyboard navigation, undo/redo, copy/paste.
- Arithmetic, ranges, linked formulas, integrated financial/logical/statistical/text functions, formatting, sort (values-only), charts and print.
- Native workbook JSON files and local autosave. Basic XLSX import/export and CSV/TSV import, CSV export.
- Preview and apply for local assistant actions; session action log and undo.
- No remote resources or application network calls. A restrictive Content Security Policy blocks network requests.
- Original interface and independent source code.

## Limitations and compatibility

This is a first engineering preview, NOT Excel feature parity or production-certified software. Supported calculations need broader validation for accounting, financial or critical applications. The grid is limited to 10,000 rows and 182 columns per worksheet; a single range operation has a 50,000-cell cap. Sorting formula-containing ranges is intentionally refused. Native workbook format retains charts; basic XLSX export does not export chart objects. Full pivot tables, filters, advanced data analysis, rich Office compatibility, collaboration, scripts/macros and a locally bundled language model are future work. Imported Excel formulas outside the implemented function set can show errors. Preserve original files when importing/exporting.

## Source layout

- layout.html: interface and CSS.
- engine.js: spreadsheet model, parser and deterministic calculation functions.
- assistant.js: offline domain-specific request interpreter, curated product help, typed operations.
- files.js: basic XLSX ZIP/OOXML import/export.
- ui.js: grid, editing, UI, undo/history, storage, charts and file actions.
- build.py: assembles the single-file runnable HTML.
- test-engine.js: Node calculations, assistant, CSV, ZIP and XLSX generation tests.
- test-browser.js: Playwright end-to-end regression test draft. Requires a working local Chromium installation; change executablePath as needed.

To rebuild from the source folder, run python3 build.py. The output is the HTML in the parent folder.
To run calculation tests, run node test-engine.js. The test writes test-export.xlsx to the source folder. In the development environment the engine assertions passed and openpyxl independently opened and checked the workbook. The full browser regression test could not run because Chromium's executable was absent. Therefore UI behavior and XLSX import have not received end-to-end browser validation.

## Distribution security

A domain ownership document and TLS certificate do not sign software packages. This preview needs no certificate because it opens locally, without a web server or native installer. For native Windows distribution, the next step is wrapping the offline app in a native desktop shell and producing an installer on the target operating system, then signing the resulting binaries with a trusted publisher code-signing certificate or using an eligible store distribution channel. Domain ownership certificates, SSL private keys and code-signing private keys must never be embedded in the application.

No commercial launch, signing, security audit or domain verification has been completed.
