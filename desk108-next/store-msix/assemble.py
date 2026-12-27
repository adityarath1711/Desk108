"""Assemble the bundled SheetMind workspace from editable sources with an exact script CSP hash."""
import base64, hashlib, re
from pathlib import Path
here=Path(__file__).resolve().parent
src=here.parent/'sheetmind-src'
h=(src/'layout.html').read_text(encoding='utf-8')
for marker,name in [('__ENGINE__','engine.js'),('__ASSISTANT__','assistant.js'),('__FILES__','files.js'),('__UI__','ui.js')]:
    assert h.count(marker)==1, marker
    h=h.replace(marker,(src/name).read_text(encoding='utf-8'))
logo='data:image/png;base64,'+base64.b64encode((here/'Assets/SheetMindLogo.png').read_bytes()).decode('ascii')
h=h.replace('<title>SheetMind AI · Offline Workspace</title>','<title>SheetMind AI · Offline Workspace</title><link rel="icon" href="'+logo+'">')
h=h.replace('<div class="logo" aria-hidden="true">S✳</div>','<div class="logo" aria-hidden="true"><img src="'+logo+'" style="width:44px;height:44px;object-fit:contain"></div>')
h=h.replace('.logo{width:40px;height:40px;border-radius:12px;background:#5bd9ac;display:grid;place-items:center;color:#102f36;font-size:23px;font-weight:900;transform:rotate(-3deg);box-shadow:0 6px 12px #0002}', '.logo{width:48px;height:48px;border-radius:10px;background:transparent;display:grid;place-items:center;flex:none}')
h=h.replace('SheetMind AI 0.1 · Offline preview','SheetMind AI 0.3 · Offline preview').replace('About SheetMind AI 0.1','About SheetMind AI 0.3')
script=re.search(r'<script>([\s\S]*?)</script>',h).group(1)
assert h.count('<script>')==1
sha=base64.b64encode(hashlib.sha256(script.encode('utf-8')).digest()).decode('ascii')
h=h.replace("script-src 'unsafe-inline'",f"script-src 'sha256-{sha}'")
out=here/'App/Web/index.html';out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(h.encode('utf-8'));print(f'Bundled {out.name}: {out.stat().st_size} bytes, SHA-256 {hashlib.sha256(out.read_bytes()).hexdigest()}')
import runpy
runpy.run_path(str(src.parent/'docmind-src/build.py'),run_name='__main__')
