# DocMind AI 0.1 — offline development preview
DocMind is the second bundled Desk 108 application. Use the DocMind button in the new Windows Store shell, or open the standalone assembled docmind.html file with a modern desktop browser. Core editing and local document commands require no web service or AI API. The local assistant is a deterministic, domain-specific command interpreter, not a trained general-purpose model.

## Implemented
- Rich text editor: headings, font/family/size, emphasis, color, alignment, lists, tables, inline local raster images, find/replace (within individual text runs), outline navigation, word/character count, snapshot undo/redo and local autosave.
- Open/save native .docmind, import basic .docx/.txt/.html, export basic .docx/.txt/static .html, browser Print/Save as PDF.
- Assistant templates for letters, business reports, meeting minutes, project proposals and resumes. Extractive summaries; limited common spelling/spacing and concise language edits; table creation and selected-text formatting. Preview and apply; text revisions append to preserve original.
- Native toolbar switches between SheetMind and DocMind, with separate offline origins and the two supplied ICO assets.

## Limitations
- Word compatibility is basic: cannot preserve all styles, numbering, headers/footers, sections, images, merged cells, comments, track changes, fields, macros, drawings, advanced layout or password-protected files. DOCX images are represented as placeholders on export; lists may become bullet paragraphs when imported. Save native backups. No direct .doc legacy binary format support.
- Browser-based continuous-page view, not fully paginated Word-style print layout. Print/PDF and native file dialogs need actual Windows verification. Font/style fidelity varies by browser and document. No collaboration, mail merge, general-purpose generation, grammar model, or production licensing gate.
- Local browser storage can be unavailable, cleared or lost with reset/uninstall. Native documents are the recommended backup. Local application stays offline, but browser runtime maintenance and Store operations may require connectivity.
- Development preview only, not code signed, not security-certified. Browser tests and Windows build must pass in GitHub Actions. Do not distribute unsigned MSIX or retire the previous approved data paths. Existing commercial licensing is not implemented.
- Gemini shared style redirected to a sign-in page; palette chosen from the supplied artwork: cyan, deep/royal blue, indigo. Artwork converted directly, not redrawn. Obtain permission for third-party logo elements before publication and make branding distinct.

## Build
From repo root: python3 desk108-next/store-msix/assemble.py
Open the resulting desk108-next/store-msix/App/Web/docmind.html in Chromium/Edge or another modern browser supporting contenteditable, Blob downloads and DecompressionStream. Run node desk108-next/tests/docmind-assistant.cjs.
The CI capture script performs real offline UI and basic interchange/security tests and generates two actual DocMind screenshots. No screenshots were generated locally because the Playwright Chromium binary is not installed in this workspace.
