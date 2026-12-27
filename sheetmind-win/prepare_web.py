"""Rebuild the local web UI, embed the Windows edition brand image entirely offline."""
from pathlib import Path
import base64
p=Path(__file__).resolve().parent
root=p.parent
src=root/'sheetmind-src'
h=(src/'layout.html').read_text()
for marker,name in [('__ENGINE__','engine.js'),('__ASSISTANT__','assistant.js'),('__FILES__','files.js'),('__UI__','ui.js')]:
    h=h.replace(marker,(src/name).read_text())
data="data:image/png;base64,"+base64.b64encode((p/'assets/logo256.png').read_bytes()).decode()
h=h.replace('<title>SheetMind AI · Offline Workspace</title>', '<title>SheetMind AI · Offline Workspace</title><link rel="icon" href="'+data+'">')
h=h.replace('<div class="logo" aria-hidden="true">S✳</div>','<div class="logo" aria-hidden="true"><img src="'+data+'" style="width:44px;height:44px;object-fit:contain"></div>')
h=h.replace('.logo{width:40px;height:40px;border-radius:12px;background:#5bd9ac;display:grid;place-items:center;color:#102f36;font-size:23px;font-weight:900;transform:rotate(-3deg);box-shadow:0 6px 12px #0002}', '.logo{width:48px;height:48px;border-radius:10px;background:transparent;display:grid;place-items:center;flex:none}')
h=h.replace('SheetMind AI 0.1 · Offline preview','SheetMind AI 0.2 · Windows edition').replace('About SheetMind AI 0.1','About SheetMind AI 0.2')
(p/'assets/SheetMind.html').write_text(h)
