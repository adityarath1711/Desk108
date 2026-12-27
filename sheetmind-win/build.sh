#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p build
python3 pebuild.py header
python3 prepare_web.py
CFLAGS="-Os -mabi=ms -fshort-wchar -ffreestanding -fno-stack-protector -fno-asynchronous-unwind-tables -fno-unwind-tables -fpie -fno-ident -fno-builtin -mno-red-zone -fno-tree-loop-distribute-patterns -fno-jump-tables -Wall -Wextra -Wno-unused-function -Wno-unused-variable -Wno-unused-const-variable"
gcc $CFLAGS -c windows.c -o build/launcher.o
ld -T link.ld -static -o build/launcher.elf build/launcher.o
python3 pebuild.py launcher build/launcher.elf build/SheetMindAI.exe
cat > build/payload.S <<'ASM'
.section .rodata
.balign 16
.global payload_app_start,payload_app_end
payload_app_start:
.incbin "build/SheetMindAI.exe"
payload_app_end:
.balign 16
.global payload_html_start,payload_html_end
payload_html_start:
.incbin "assets/SheetMind.html"
payload_html_end:
.balign 16
.global payload_ico_start,payload_ico_end
payload_ico_start:
.incbin "assets/SheetMind.ico"
payload_ico_end:
.section .note.GNU-stack,"",@progbits
ASM
gcc -c build/payload.S -o build/payload.o
gcc $CFLAGS -DSETUP -c windows.c -o build/setup.o
ld -T link.ld -static -o build/setup.elf build/setup.o build/payload.o
python3 pebuild.py setup build/setup.elf ../SheetMind-AI-Setup-0.2-x64.exe
