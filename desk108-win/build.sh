#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p build
python3 pebuild.py header
python3 generate_catalog.py
# Use the exact previous SheetMind Windows release.
test -f ../sheetmind-win/build/SheetMindAI.exe
test -f ../SheetMind-AI-Setup-0.2-x64.exe
cat > build/sheet_payload.S <<'ASM'
.section .rodata
.balign 16
.global sheet_app_start,sheet_app_end
sheet_app_start:
.incbin "../sheetmind-win/build/SheetMindAI.exe"
sheet_app_end:
.balign 16
.global sheet_html_start,sheet_html_end
sheet_html_start:
.incbin "../sheetmind-win/assets/SheetMind.html"
sheet_html_end:
.balign 16
.global sheet_ico_start,sheet_ico_end
sheet_ico_start:
.incbin "../sheetmind-win/assets/SheetMind.ico"
sheet_ico_end:
.balign 16
.global sheet_setup_start,sheet_setup_end
sheet_setup_start:
.incbin "../SheetMind-AI-Setup-0.2-x64.exe"
sheet_setup_end:
.section .note.GNU-stack,"",@progbits
ASM
CFLAGS="-Os -mabi=ms -fshort-wchar -ffreestanding -fno-stack-protector -fno-asynchronous-unwind-tables -fno-unwind-tables -fpie -fno-ident -fno-builtin -mno-red-zone -fno-tree-loop-distribute-patterns -fno-jump-tables -Wall -Wextra -Wno-unused-function -Wno-unused-variable -Wno-unused-const-variable -Wno-misleading-indentation"
gcc $CFLAGS -c manager.c -o build/manager.o
gcc -c build/sheet_payload.S -o build/sheet_payload.o
ld -T link.ld -static -o build/manager.elf build/manager.o build/sheet_payload.o
python3 pebuild.py manager build/manager.elf build/Desk108.exe
cat > build/manager_payload.S <<'ASM'
.section .rodata
.balign 16
.global payload_manager_start,payload_manager_end
payload_manager_start:
.incbin "build/Desk108.exe"
payload_manager_end:
.balign 16
.global payload_sheet_icon_start,payload_sheet_icon_end
payload_sheet_icon_start:
.incbin "assets/SheetMind.ico"
payload_sheet_icon_end:
.section .note.GNU-stack,"",@progbits
ASM
gcc $CFLAGS -c setup.c -o build/setup.o
gcc -c build/manager_payload.S -o build/manager_payload.o
ld -T link.ld -static -o build/setup.elf build/setup.o build/manager_payload.o
python3 pebuild.py setup build/setup.elf ../Desk108_Setup.exe
