# Desk 108 next-release development kit — 0.3 candidate

This additive kit belongs alongside the current private Desk108 GitHub repository. It contains static security findings, improved SheetMind source, a new conventional Windows Store package candidate, a Store listing draft/logo files and reproducible screenshot job, and an offline license cryptographic prototype. It intentionally contains **no legacy Windows EXE or signed installer**, no private signing key, no live payment integration, and no release deployment.

## Install source in existing private repository

Extract the outer ZIP. Upload the whole `desk108-next/` directory at repository root, alongside `common/`, `desk108-win/`, etc. Do not overwrite the legacy source or workflow. Add `.github/workflows/desk108-store-msix.yml` at repository root (GitHub's web upload often skips hidden folders; use Add file → Create new file and paste the workflow's content if necessary). Commit direct to main only if you intend to add these files. Go to Actions → **Desk 108 Store MSIX Candidate** → Run workflow. Leave both identity fields empty for an internal development candidate. No publish or code signing takes place. Review both package and screenshots jobs, then download the internal artifacts.

After Microsoft developer verification, reserve the app name and copy the exact Identity Name and Identity Publisher from Partner Center. Run again with both inputs to build a package with the actual identity. This is not a substitute for Store certification/testing. Do not use a placeholder identity in a real submission. Do not install an unsigned MSIX on a normal customer's machine, do not turn off Smart App Control. Test signing/certification in an isolated Windows environment under standard Microsoft development procedures.

## What is already tested

Locally: previous engine test suite (22 reported assertions), additional JS tests for bounded ZIP parsing/CRC and formula exports, basic compound-interest rate and EMI requests, four offline token tests. Local assembled HTML, manifest/project XML, YAML and image asset dimensions were verified. Actual Windows .NET/MSIX build, WACK/Defender, real GUI browser screenshot and Store certification are pending; local Chromium wrapper exists but its binary is unavailable. CI will attempt those build and browser steps. No old flagged EXE executed.

## Work remaining

Read `SECURITY-AUDIT.md`, `licensing/INTEGRATION.md`, and `store-listing/LISTING.md` before publishing. Keep current downloads restricted until Microsoft security analysis and security remediation are complete. Version is intentionally `0.3.0.0` for this candidate (SheetMind 0.3 preview). The new MSIX ships only one bundled local workspace; Store handles install/update/remove. It does not reproduce the old separate-EXE app manager, which remains under review. Real licensing requires distinct approved Desk 108 payment data and server/desktop integration. Existing Vercel site unchanged.

Build dependencies: Microsoft .NET 10, WebView2 SDK via NuGet (pinned 1.0.4443.33), Windows SDK MakeAppx, Python (assembly), Node (test tooling); GitHub build may download these development dependencies. Workbook use requires no external AI API. Native host requires installed Microsoft Edge WebView2 Runtime. The workflow uses manual trigger so private repository minutes are consumed only when you run it.

Local node checks: `node desk108-next/sheetmind-src/test-engine.js`, `node desk108-next/tests/security-and-assistant.cjs`, `node --test desk108-next/licensing/entitlement.test.mjs`. From repository root, Python assembly: `python3 desk108-next/store-msix/assemble.py`. Preview the assembled HTML using a modern browser only after reviewing source; this is not a production package.
