"""Build a self-contained DocMind page using the hardened archive reader from SheetMind."""
import base64, hashlib, re
from pathlib import Path
root=Path(__file__).resolve().parent
suite=root.parent
h=(root/'layout.html').read_text(encoding='utf-8')
# Reuse the existing vetted archive writer/reader; don't include any spreadsheet functions.
src=(suite/'sheetmind-src/files.js').read_text(encoding='utf-8')
start=src.index(' const enc=')
end=src.index(' function exportXlsx')
archive='const DocZip=(()=>{\n'+src[start:end]+'\nreturn {zip,unzip};})();'
# Never splice arbitrary executable code from documents, only the project's own source.
for marker,body in [('__ZIP__',archive),('__ASSISTANT__',(root/'assistant.js').read_text(encoding='utf-8')),('__FILES__',(root/'files.js').read_text(encoding='utf-8')),('__UI__',(root/'ui.js').read_text(encoding='utf-8'))]:
    assert h.count(marker)==1,marker
    h=h.replace(marker,body)
logo='data:image/png;base64,'+base64.b64encode((suite/'store-msix/Assets/DocMindLogo.png').read_bytes()).decode()
h=h.replace('__LOGO__',logo)
assert h.count('<script>')==1
script=re.search(r'<script>([\s\S]*?)</script>',h).group(1)
sha=base64.b64encode(hashlib.sha256(script.encode('utf-8')).digest()).decode()
h=h.replace("script-src 'HASH'",f"script-src 'sha256-{sha}'")
out=suite/'store-msix/App/Web/docmind.html'
out.parent.mkdir(parents=True,exist_ok=True)
out.write_bytes(h.encode('utf-8'))
print('DocMind assembled:',out.name,out.stat().st_size,'bytes',hashlib.sha256(out.read_bytes()).hexdigest())
