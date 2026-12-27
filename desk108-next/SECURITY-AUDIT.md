# Desk 108 / SheetMind AI — pre-release security review

Date: 27 December 2026. Scope: static review of the recovered Desk 108 Windows source, SheetMind web workspace source, and user-provided GitHub development artifacts. This is an engineering review, **not** a professional penetration test, malware clearance, or Microsoft determination. No flagged executable was run. The submitted Microsoft verdict was still pending in the last screenshot.

## Reviewed GitHub artifacts

Source commit reported by BUILD-INFO.txt: `67a368f180e886b22965948db5fee670541a90fd`.

- `Desk108_Setup.exe` SHA-256 `fb57c972bfa021f0eb7386ad783667994114750af55d726deed4984bad1a7863`.
- `SheetMind-AI-Setup-0.2-x64.exe` SHA-256 `151321833b8876c63a3303c262e64b9bccb090e7778cd55dde3acb0958b51d81`.
- Previous artifact checksum validation was successful; PE certificate tables are empty. File integrity does not establish safety. These hashes refer only to the uploaded GitHub artifact, not every older website build or separate Microsoft submission.

## Findings and disposition

| ID | Priority | Evidence / risk | Disposition |
|---|---|---|---|
| A-01 | Release blocker | Microsoft reported an initial malware detection and final determination was pending; unsigned binaries have no publisher trust. A detection cannot be explained away by the missing signature. | Do not run or distribute the two legacy EXEs. Keep investigating the actual named detection and ask Microsoft for the final result. No old EXE is included in this development kit. |
| A-02 | High | Custom `pebuild.py` constructs PE headers and imports; `build.sh` explicitly disables stack protector and unwind tables. PE inspection shows ASLR/NX flags, but no exception table or load-configuration directory and no signature. The approach lacks ordinary compiler/linker assurance. | Retire this custom toolchain for the Store package. Standard .NET 10 desktop host + Windows SDK MSIX packaging; Windows compilation, dependencies, WACK and actual tests remain required. Do not use this to evade or suppress a detection. |
| A-03 | High | Custom self-copying uninstall executables, PID-derived temporary names, and direct registry/shortcut/file operations (`setup.c`, `windows.c`, `common.h`) make process/file lifecycle difficult to secure and review. Installation paths are user-writable; reparse points, race conditions, incomplete writes have not been fully assessed. | Store package has no legacy installer, custom uninstaller, downloaded binaries or registry scripts. OS installs/updates/removes the bundled app. |
| A-04 | Medium | Legacy standalone launcher sets browser options including `--disable-component-update`; browser executable candidates and profile isolation are not verified against native security expectations. | New host uses supported WebView2 APIs, no browser security-disabling flags, no native JS bridge, and restricts app navigation/resources; OS/runtime traffic and actual host behavior require native verification. |
| A-05 | High | XLSX ZIP importer previously trusted claimed uncompressed lengths and fully allocated decompressed output before checking; omitted CRC and strong bounds checks. Malformed workbooks could exhaust memory or corrupt import. | Hardened entry/central directory bounds, encryption exclusion, duplicates/path validation, streamed expansion limits and CRC; regression tests include false size, corrupt data, and deflate overrun. No arbitrary disk extraction. |
| A-06 | High | Spreadsheet exports could turn untrusted formula-like text into active formulas in external software. Existing XLSX writer emitted unknown functions directly. | CSV export neutralizes formula-like strings; XLSX export preserves unsupported/external formula strings as text, only engine-recognized functions/references pass. Preserve native workbook for exact originals. This is defense-in-depth, not a proof against all spreadsheet formula injection. |
| A-07 | Medium | Local page already had CSP, but inline scripts were allowed generally. | New assembler hashes the bundled script and disables general inline script execution while retaining local CSS and data images. Host restricts remote navigation/resource requests and permissions. Actual browser regression pending. |
| A-08 | Release blocker | Existing website payment system concerns MailMind email plans; `activePlan` may include manual test records. No verified Desk 108-specific commercial entitlement service or device binding exists. | Implement separate Desk 108 product SKU, provider-verified state, server-only signing and signed offline entitlements. Prototype is tested but not wired into production. No subscription is taken or granted by this candidate. |
| A-09 | Medium | Local browser storage is not equivalent to durable workbook backups; MSIX reset/uninstall may remove profile data. | Explicit export reminders; test native save, reset, deletion and recovery prior to publication. |

## Release gates (all pending unless stated)

1. Wait for independent analysis of the submitted legacy binaries; investigate detections rather than copying, repackaging or changing signatures to avoid them. Remove/disable public direct legacy downloads pending review.
2. Compile candidate with standard Windows SDK and .NET; inspect dependency audit and lock file. Run Windows App Certification Kit and Defender on unchanged final candidate. No bypass of Windows security or verification.
3. Native Windows 10/11 x64 clean-user/VM test: prerequisites, startup, offline workload, user-selected file reads/writes, no remote app requests, recovery, Store install/update/uninstall; test access control and package integrity. Windows host not executed here.
4. Verify real Store identities from Partner Center, capability explanation (`runFullTrust` for classic desktop host), current policies and screenshots from the final candidate. Store certification/signing is separate from malware analysis.
5. Validate billing and security code, key management/tamper tests, refunds, chargebacks, cancellation, seat/device policy and data preservation; independently test accounting calculations and XLSX fidelity. Do not advertise full feature parity or general-purpose AI.

## Reference documentation
- Microsoft Smart App Control: https://support.microsoft.com/en-us/windows/security/threat-malware-protection/smart-app-control-frequently-asked-questions
- Microsoft Store policies: https://learn.microsoft.com/windows/uwp/publish/store-policies
- MSIX manual packaging: https://learn.microsoft.com/en-us/windows/msix/desktop/desktop-to-uwp-manual-conversion
- MSIX isolation: https://learn.microsoft.com/en-us/windows/msix/msix-containerization-overview
- WebView2 local content: https://learn.microsoft.com/microsoft-edge/webview2/concepts/working-with-local-content
