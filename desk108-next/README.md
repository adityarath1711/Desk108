# Desk 108 version 0.4 — DocMind AI & refreshed icons
Additive follow-up to Desk 108 v0.3.0.0 (successfully built previously). The kit updates the existing desk108-next folder, adds DocMind AI 0.1 and both supplied ICO icons, and retains SheetMind AI 0.3 and the tested but not production-integrated offline licensing prototype. The existing website, legacy Windows source, and cross-platform workflow are unchanged. No installer binaries are included. The GitHub repository stays private.

## Upload and build
1. Extract the outer zip; upload the complete desk108-next directory at the repository root, replacing the files with identical paths within that directory. Preserve existing other folders and old cross-platform workflow. 
2. Update the existing root .github/workflows/desk108-store-msix.yml with the provided new workflow contents (GitHub web editor may skip hidden folders). Do not overwrite the original cross-platform workflow. Commit.
3. Actions → Desk 108 Store MSIX Candidate v0.4 → Run workflow. Leave package identity and publisher blank for an internal test candidate, or use exact Partner Center identity only when verification is complete.
4. Download both resulting v0.4 artifacts: unsigned MSIX and genuine workbook/document screenshots. Return them for inspection before installation. The run does not publish or sign anything.

The 0.4 MSIX is a bundled suite with a native app-switcher, not a per-app outside-Store installer manager. Previous SheetMind host name, local storage profile and tests remain. DocMind gets a distinct local origin, with the same runtime isolation and restricted permissions. Icons appear in both native launcher buttons and in the editors; the suite's Store icon remains Desk108.

## Local checks
Run:
- node desk108-next/sheetmind-src/test-engine.js
- node desk108-next/tests/security-and-assistant.cjs
- node desk108-next/tests/docmind-assistant.cjs
- node --test desk108-next/licensing/entitlement.test.mjs
- python3 desk108-next/store-msix/assemble.py

The built HTML pages are ready to open in a current desktop browser (no external AI API). Core Node tests and assembly passed locally; actual Windows host/MSIX compilation, browser UI/OOXML tests and screenshots need CI (Windows SDK and Chromium are unavailable here). Linux/macOS can use the portable HTML; native installers for the updated suite have not yet been built. No legacy flagged EXE is executed, included or modified. Review the previous SECURITY-AUDIT.md and updated DOCMIND-SECURITY.md.

## Product status
Read docmind-src/README.md for actual capabilities and limitations. The local assistant drafts templates, summaries and basic edits; it is not a general-purpose language model. No exact Microsoft Word UI or full DOCX parity. The Gemini style reference requires sign-in, so the palette is inferred from the supplied document logo. MailMind AI site and payment systems are unchanged; licensing remains a prototype and this release has no production subscription gate. Use development packages only, and verify ownership/permissions for logo elements before commercial publication.
