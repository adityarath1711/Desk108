from pathlib import Path
p=Path(__file__).resolve().parent
h=(p/'layout.html').read_text()
for marker,name in [('__ENGINE__','engine.js'),('__ASSISTANT__','assistant.js'),('__FILES__','files.js'),('__UI__','ui.js')]:
    h=h.replace(marker,(p/name).read_text())
(p.parent/'SheetMind-AI-0.1.html').write_text(h)
