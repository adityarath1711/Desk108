import json
from pathlib import Path
p=Path(__file__).resolve().parent;data=json.loads((p/'catalog.json').read_text())
lines=['/* Generated from catalog.json by generate_catalog.py */','typedef struct{W name[32],category[32],desc[64],letter[4],status[56];D color;} CatalogApp;','static const CatalogApp catalog[]={']
for a in data['apps']:
    rgb=a['color'][1:];color=int(rgb[:2],16)|(int(rgb[2:4],16)<<8)|(int(rgb[4:6],16)<<16)
    f=lambda t:'L'+json.dumps(t,ensure_ascii=False)
    lines.append('{'+','.join([f(a['name']),f(a['category']),f(a['description']),f(a['short']),f(a.get('detail','Version 0.2.0 • Offline package')),f'0x{color:06x}'])+'},')
lines+=['};',f'#define APP_COUNT {len(data["apps"])}']
(p/'catalog.h').write_text('\n'.join(lines)+'\n')
