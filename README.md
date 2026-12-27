# Desk 108 cross-platform 0.1.0 preview

The existing Windows native manager remains unchanged. The new Linux and macOS managers share a POSIX-shell installation core and the existing SheetMind 0.2 offline HTML spreadsheet engine. Linux uses a Python/Tk desktop interface and macOS uses a native OS dialog launcher (AppleScript). There are no external AI APIs, network services, account requirements or remote updates. A locally installed recent browser is required to open SheetMind. Full LLM functionality and paid activation are not implemented.

## Install and test

- macOS 12+ (Intel and Apple Silicon): extract the ZIP and move **Desk 108.app** to Applications, then open it in an authorized testing environment. It is an architecture-neutral shell-based application bundle, not a signed DMG. It has not been run on macOS and is not notarized. Do not disable security protections.
- Debian/Ubuntu Linux: install the .deb with your normal package manager (e.g. `sudo apt install ./Desk108-Linux-0.1.0-all.deb`). Dependencies: Python 3, Tkinter, xdg-utils and a current installed web browser. The system package is architecture-independent; it has not been tested on ARM hardware.
- Other Linux: unpack the .tar.gz then run `./Desk108-Linux/launch-desk108.sh`. Requires Python 3 with Tkinter, xdg-utils, and a recent browser. This is a portable archive, not an RPM or AppImage.

Open the manager and install SheetMind AI. The application files install under the current user only, independent from the manager package. Installing verifies the embedded payload's SHA-256. Repair backs up different builds before replacing their file. Open launches the installed local HTML in the default browser, without the need for internet. Removing SheetMind deletes only the known app file, leaving exported workbooks and backups untouched. Browser autosave is localStorage, tied to the browser/profile and file URL; browser behavior differs, so always export important workbooks into an explicit file. The manager's workbook folder is a convenience location, not automatic storage. Removing the manager itself leaves installed SheetMind and exported data in place. Close the SheetMind browser window before modifying its installed file.

The Linux package can be uninstalled with the package manager; portable archives can be removed by deleting the extracted manager directory. On macOS remove only the Desk 108 app bundle. This does not delete your user data.

## Status and limitations

Unsigned previews. Windows installer tested with simulated Windows APIs only. Linux command-line workflows and packaged file integrity tested on x86_64 Linux; Tk full desktop testing and ARM testing not completed. macOS bundle structure, shell syntax and simulated Darwin paths checked, but actual AppleScript execution, Gatekeeper and browser launch require a Mac. This implementation is not Tauri because Rust/Tauri toolchains and a macOS build host were not available. The website release switch remains disabled until authorized testing. No public sale or subscription claims.
