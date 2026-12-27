# Microsoft Store listing — Desk 108

Draft for Partner Center once business verification, Windows testing, security review and certification requirements are satisfied. The Store edition is initially a bundled SheetMind workspace, not a launcher that downloads or installs arbitrary external executables. Only describe features actually shipped. No paid claim until subscription enforcement and prices are ready.

**Product name:** Desk 108 (reserve this exact name if available; if unavailable choose a distinct variant)

**Publisher:** Mail Mind AI (as entered during onboarding; match Partner Center identity)

**Category:** Productivity (or closest available category)

**Short description:** An offline spreadsheet workspace with a built-in assistant that turns everyday spreadsheet requests into reviewable actions.

**Description:**
Desk 108 brings a focused, local spreadsheet workspace to your Windows desktop. Its first included application, SheetMind AI, lets you create and edit workbooks, organize worksheets, calculate using natural-language requests, apply formatting and visualize tables with charts.

Ask SheetMind to total a column, calculate interest, or create a chart. Review the proposed action before applying it. Calculations run locally using a deterministic spreadsheet engine and a built-in, domain-specific request interpreter. An internet connection or external AI API is not required for these workbook actions. This assistant is not a general-purpose language model.

Open and export basic XLSX and CSV files, or save the native SheetMind workbook format to retain your work. Some advanced Excel functions and formatting are not supported; keep original files and explicitly export backups. The Store edition contains SheetMind only. Other Desk 108 applications are not included in this release.

**Features:**
- Multi-worksheet spreadsheet grid, formatting, calculations and charts.
- Local natural-language assistant with preview and apply.
- Simple and compound interest, rate and monthly loan payment calculations using provided cell inputs; verify results for critical use.
- Native workbook save; basic XLSX/CSV interchange; offline worksheet operations.

**Requirements:** Windows desktop 10 version 2004 or later / Windows 11, x64; Microsoft Edge WebView2 Runtime. Final supported OS and build verified during native tests.

**Support email:** support@mailmindai.online

**Website:** https://www.mailmindai.online/

**Privacy URL (existing site, verify it is live and update it to accurately cover the packaged desktop app before submission):** https://www.mailmindai.online/privacy-policy

**Search keywords:** spreadsheet, workbook, offline spreadsheet, local spreadsheet assistant, calculations, productivity

**Price and subscription:** Do not publish a commercial pricing claim until the entitlement integration, payment/refund flow and Store disclosures are ready. The unsigned candidate has no subscription enforcement; it is for internal evaluation only.

## Assets
- `Desk108-300.png` and `SheetMind-300.png`: brand artwork resized from existing project assets. Verify ownership/permissions and distinct identity, particularly any third-party trademark elements, before Store submission; avoid suggesting affiliation or endorsement.
- Package assets are in `../store-msix/Assets/` (50, 44 and 150 px PNGs). They are separate from Store listing artwork.
- `capture.cjs` produces 1440×900 genuine screenshots of the bundled workspace using a clean demo book. The local Chromium browser binary is absent, so no genuine screenshots were captured locally. The CI job generates them (initial visual and functional verification still required).
- Screenshot captions: (1) Organize worksheets, data and calculations in a local spreadsheet workspace. (2) Ask for an interest calculation and review the assistant's action. (3) Create a chart from a worksheet table.
- Verify the screenshots match the final Windows host and remove any personal data. Prefer screenshots captured from the actual Windows MSIX when it is available; do not market planned features.

Sources: https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/screenshots-and-images ; https://learn.microsoft.com/windows/uwp/publish/store-policies
