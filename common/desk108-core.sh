#!/bin/sh
# All installation/file operations are local, per-current-user and confined to
# the known Desk 108 paths. No network, external AI service or shell eval.
set -eu
umask 077
RES=$(CDPATH= cd -- "$(dirname "$0")" && pwd -P)
PAYLOAD="$RES/SheetMind.html"
HASHFILE="$RES/SheetMind.sha256"
case "$(uname -s)" in
  Darwin) ROOT="$HOME/Library/Application Support/Desk108";;
  Linux) ROOT="${XDG_DATA_HOME:-$HOME/.local/share}/desk108";;
  *) printf '%s\n' 'This launcher supports macOS and Linux.' >&2; exit 1;;
esac
APP="$ROOT/apps/SheetMind AI"
FILE="$APP/SheetMind.html"
DATA="$ROOT/workbooks"
fail(){ printf '%s\n' "$*" >&2; exit 1; }
hash(){
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1" | cut -d' ' -f1
  else shasum -a 256 "$1" | cut -d' ' -f1; fi
}
expected(){ cat "$HASHFILE"; }
verify_bundle(){
  [ -f "$PAYLOAD" ] && [ -f "$HASHFILE" ] || fail 'Bundled SheetMind file is missing.'
  [ "$(hash "$PAYLOAD")" = "$(expected)" ] || fail 'Bundled SheetMind failed integrity verification.'
}
status(){
  if [ ! -e "$FILE" ] && [ ! -L "$FILE" ]; then printf '%s\n' AVAILABLE
  elif [ -f "$FILE" ] && [ ! -L "$FILE" ] && [ "$(hash "$FILE")" = "$(expected)" ]; then printf '%s\n' INSTALLED
  else printf '%s\n' DIFFERENT; fi
}
install(){
  verify_bundle
  current=$(status)
  [ "$current" != DIFFERENT ] || fail 'A different or incomplete build exists. Use Repair to back up and replace it.'
  [ "$current" != INSTALLED ] || { printf '%s\n' 'SheetMind is already installed.'; return; }
  mkdir -p "$APP" "$DATA"
  temp=$(mktemp "$APP/.sheetmind.XXXXXX")
  trap 'rm -f "$temp"' EXIT HUP INT TERM
  cp "$PAYLOAD" "$temp"
  [ "$(hash "$temp")" = "$(expected)" ] || fail 'Copy failed integrity verification.'
  mv -f "$temp" "$FILE"
  trap - EXIT HUP INT TERM
  printf '%s\n' 'SheetMind AI installed.'
}
repair(){
  verify_bundle
  current=$(status)
  if [ "$current" = DIFFERENT ]; then
    [ ! -L "$FILE" ] && [ -f "$FILE" ] || fail 'Unexpected file type; resolve manually. No files were removed.'
    mkdir -p "$ROOT/backups"
    backup=$(mktemp "$ROOT/backups/SheetMind.previous.XXXXXX")
    cp "$FILE" "$backup" || fail 'Backup failed; original preserved.'
    # Stage before replacing. No deletion of the old app unless the copy verified.
    temp=$(mktemp "$APP/.sheetmind.XXXXXX")
    trap 'rm -f "$temp"' EXIT HUP INT TERM
    cp "$PAYLOAD" "$temp"
    [ "$(hash "$temp")" = "$(expected)" ] || fail 'Copy failed integrity verification.'
    mv -f "$temp" "$FILE"
    trap - EXIT HUP INT TERM
    printf '%s\n' "SheetMind repaired. Previous file saved in $backup"
  else install; fi
}
open_path(){
  case "$(uname -s)" in
    Darwin) open "$1";;
    Linux)
      command -v xdg-open >/dev/null 2>&1 || fail 'Install xdg-utils and a browser first.'
      # A desktop opener may wait until the application closes.
      nohup xdg-open "$1" </dev/null >/dev/null 2>&1 &
      ;;
  esac
}
case "${1:-}" in
  status) status;;
  install) install;;
  repair) repair;;
  open) [ "$(status)" = INSTALLED ] || fail 'Install or repair SheetMind before opening it.'; open_path "$FILE"; printf '%s\n' 'SheetMind launch requested.';;
  uninstall)
    if [ -d "$FILE" ] && [ ! -L "$FILE" ]; then fail 'Unexpected directory at app path; resolve manually.'; fi
    rm -f "$FILE"
    printf '%s\n' 'SheetMind removed. Exported workbooks, backups and browser storage were not deleted.';;
  data-path) printf '%s\n' "$DATA";;
  app-path) printf '%s\n' "$FILE";;
  open-data) mkdir -p "$DATA"; open_path "$DATA"; printf '%s\n' 'Workbook folder launch requested.';;
  verify) verify_bundle; printf '%s\n' 'Bundled SheetMind SHA-256 verified.';;
  *) printf '%s\n' 'Usage: desk108-core.sh status|install|repair|open|uninstall|data-path|app-path|open-data|verify'; exit 2;;
esac
