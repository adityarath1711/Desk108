#!/bin/sh
set -eu
DIR=$(CDPATH= cd -- "$(dirname "$0")" && pwd -P)
if ! command -v python3 >/dev/null 2>&1; then echo 'Desk 108 requires Python 3 and Tkinter.' >&2; exit 1; fi
if ! python3 -c 'import tkinter' >/dev/null 2>&1; then echo 'Install your distribution’s Python 3 Tkinter package before starting Desk 108.' >&2; exit 1; fi
exec python3 "$DIR/manager.py" "$@"
