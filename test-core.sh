#!/bin/sh
set -eu
cd "$(dirname "$0")"
T=$(mktemp -d "$PWD/../build/test.XXXXXX")
trap 'rm -rf "$T"' EXIT
C="$PWD/common/desk108-core.sh"
export HOME="$T/home with spaces"
export XDG_DATA_HOME="$T/linux data"
mkdir -p "$HOME" "$XDG_DATA_HOME" "$T/bin"
run_checks(){
  [ "$("$C" status)" = AVAILABLE ]
  "$C" verify
  "$C" install
  [ "$("$C" status)" = INSTALLED ]
  path=$("$C" app-path); data=$("$C" data-path)
  cmp "$path" common/SheetMind.html
  printf 'My exported workbook\n' > "$data/saved-workbook.sheetmind"
  "$C" install
  printf 'another build\n' > "$path"
  [ "$("$C" status)" = DIFFERENT ]
  if "$C" install; then echo 'ERROR: silently overwrote different build' >&2;exit 1;fi
  "$C" repair
  [ "$("$C" status)" = INSTALLED ]
  cmp "$path" common/SheetMind.html
  backupdir=$(dirname "$(dirname "$(dirname "$path")")")/backups
  grep -q 'another build' "$backupdir"/SheetMind.previous.*
  "$C" uninstall
  [ "$("$C" status)" = AVAILABLE ]
  [ -f "$data/saved-workbook.sheetmind" ]
  "$C" install
  [ -f "$data/saved-workbook.sheetmind" ]
  echo "PASS: $(uname -s) install, different-build protection, repair/backup, uninstall/reinstall and workbook preservation."
}
run_checks
# Exercise Apple-specific path selection using a mocked uname. No claim of actual macOS execution.
printf '#!/bin/sh\nprintf "%s\\n" Darwin\n' '%s' > "$T/bin/uname"
chmod 755 "$T/bin/uname"
PATH="$T/bin:$PATH" run_checks
# Check corrupt package rejected before installing or replacing.
cp -R common "$T/corrupt"
printf 'bad' >> "$T/corrupt/SheetMind.html"
if "$T/corrupt/desk108-core.sh" verify;then echo 'ERROR: corrupt payload accepted' >&2;exit 1;fi
echo 'PASS: corrupted payload rejected.'
