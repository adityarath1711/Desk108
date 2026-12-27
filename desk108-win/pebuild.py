"""Minimal PE32+ builder for freestanding x86-64 GCC code with the Windows ABI.
Uses no third-party toolchain or external packages. No Windows APIs are executed here.
"""
import struct as S
from pathlib import Path
import json, subprocess, sys
BASE=0x140000000
SA=0x1000; FA=0x200
p=Path(__file__).resolve().parent
w=lambda fmt,*v:S.pack('<'+fmt,*v)
align=lambda v,a:(v+a-1)//a*a
apis=json.loads((p/'apis.json').read_text())
def header():
    items=[]; index=0
    for dll,names in apis.items():
        for n in names:
            items.append(f'#define I_{n} {index}');index+=1
        index+=1
    (p/'api_indices.h').write_text('\n'.join(items)+f'\n#define IMPORT_COUNT {index}\n')
    return index

def elf_info(path):
    b=path.read_bytes(); assert b[:5]==b'\x7fELF\x02'
    shoff=S.unpack_from('<Q',b,40)[0]; shsize,shnum,shstr=S.unpack_from('<HHH',b,58)
    sh=[S.unpack_from('<IIQQQQIIQQ',b,shoff+i*shsize) for i in range(shnum)]
    ss=sh[shstr]; strings=b[ss[4]:ss[4]+ss[5]]
    def cstr(z,o):return z[o:z.index(b'\0',o)].decode()
    sections={cstr(strings,x[0]):(x[3],x[5],b[x[4]:x[4]+x[5]] if x[1]!=8 else b'') for x in sh}
    syms={}
    for x in sh:
        if x[1]!=2:continue
        st=sh[x[6]]; sb=b[st[4]:st[4]+st[5]]
        for i in range(x[4],x[4]+x[5],x[9]):
            stname,info,other,ndx,val,size=S.unpack_from('<IBBHQQ',b,i)
            if stname:syms[cstr(sb,stname)]=val
    return sections,syms

def make_imports(rva,iat_rva):
    n=len(apis); buf=bytearray((n+1)*20); iat=bytearray(); index=0
    def add(b,al=1):
        while len(buf)%al:buf.append(0)
        pos=len(buf);buf.extend(b);return rva+pos
    for i,(dll,names) in enumerate(apis.items()):
        dllr=add(dll.encode()+b'\0')
        addresses=[add(b'\0\0'+name.encode()+b'\0',2) for name in names]
        thunk=b''.join(w('Q',x) for x in addresses+[0]); ilt=add(thunk,8)
        S.pack_into('<IIIII',buf,20*i,ilt,0,0,dllr,iat_rva+index*8)
        iat+=thunk;index+=len(names)+1
    return bytes(buf),bytes(iat),(n+1)*20

def resource(icon,rv):
    """RT_ICON, RT_GROUP_ICON, and RT_MANIFEST, all language-neutral (1033)."""
    data=Path(icon).read_bytes()
    reserved,typ,count=S.unpack_from('<HHH',data,0);assert reserved==0 and typ==1
    imgs=[];group=bytearray(w('HHH',0,1,count))
    for i in range(count):
        width,height,cols,res,planes,bits,size,off=S.unpack_from('<BBBBHHII',data,6+16*i)
        imgs.append((i+1,data[off:off+size]))
        group.extend(w('BBBBHHIH',width,height,cols,res,planes,bits,size,i+1))
    manifest=b'''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0"><assemblyIdentity version="0.1.0.0" processorArchitecture="amd64" name="Mind.Desk108" type="win32"/><description>Desk 108 Desktop Application Manager</description><trustInfo xmlns="urn:schemas-microsoft-com:asm.v3"><security><requestedPrivileges><requestedExecutionLevel level="asInvoker" uiAccess="false"/></requestedPrivileges></security></trustInfo><compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1"><application><supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}"/></application></compatibility></assembly>'''
    types={3:imgs,14:[(1,bytes(group))],24:[(1,manifest)]}
    out=bytearray()
    def alloc(n,al=4):
        out.extend(b'\0'*(align(len(out),al)-len(out)));o=len(out);out.extend(b'\0'*n);return o
    def node(n):
        o=alloc(16+8*n);S.pack_into('<IIHHHH',out,o,0,0,0,0,0,n);return o
    root=node(len(types))
    for i,(tp,entries) in enumerate(types.items()):
        t=node(len(entries));S.pack_into('<II',out,root+16+8*i,tp,t|0x80000000)
        for j,(ident,raw) in enumerate(entries):
            lang=node(1);S.pack_into('<II',out,t+16+8*j,ident,lang|0x80000000)
            de=alloc(16);S.pack_into('<II',out,lang+16,1033,de)
            o=alloc(len(raw));out[o:o+len(raw)]=raw
            S.pack_into('<IIII',out,de,rv+o,len(raw),0,0)
    return bytes(out)

def build(name,elf,out):
    sec,sym=elf_info(elf)
    assert 'entry' in sym and 'iat' in sym
    # ELF RVAs already fixed by linker. Code uses only RIP-relative addressing.
    specs=[]
    for k,flags in [('.text',0x60000020),('.rdata',0x40000040),('.data',0xc0000040),('.bss',0xc0000080)]:
        if k in sec and sec[k][1]:
            addr,size,raw=sec[k];specs.append([k,addr-BASE,size,bytearray(raw),flags])
    ep=sym['entry']-BASE;ia=sym['iat']-BASE
    nr=align(max(r+size for _,r,size,_,_ in specs),SA)
    im,iat,ilen=make_imports(nr,ia)
    found=False
    for n,r,z,raw,fl in specs:
        if r<=ia and ia+len(iat)<=r+len(raw):
            raw[ia-r:ia-r+len(iat)]=iat;found=True
    assert found,'IAT not found in initialized data'
    specs.append(['.idata',nr,len(im),bytearray(im),0xc0000040])
    ir=nr;nr=align(nr+len(im),SA)
    rs=resource(p/'assets/Desk108.ico',nr);rr=nr;specs.append(['.rsrc',nr,len(rs),bytearray(rs),0x40000040]);nr=align(nr+len(rs),SA)
    # All executable references are RIP-relative. A relocation block containing only ABSOLUTE
    # entries permits normal ASLR without patching any program addresses.
    rel=w('IIHH',0x1000,12,0,0);relr=nr;specs.append(['.reloc',nr,len(rel),bytearray(rel),0x42000040]);nr=align(nr+len(rel),SA)
    header_size=align(0x80+4+20+240+40*len(specs),FA)
    dos=bytearray(0x80);dos[:2]=b'MZ';S.pack_into('<I',dos,0x3c,0x80);dos[0x40:0x40+len(b'This program requires Windows.\r\n$')]=b'This program requires Windows.\r\n$'
    coff=w('HHIIIHH',0x8664,len(specs),0,0,0,240,0x22)
    sized=sum(align(len(raw),FA) for _,_,_,raw,f in specs if f&0x40);szc=sum(align(len(raw),FA) for _,_,_,raw,f in specs if f&0x20);szu=sum(size for _,_,size,r,f in specs if f&0x80)
    opt=w('HBBIIIIIQIIHHHHHHIIIIHHQQQQII',0x20b,1,0,szc,sized,szu,ep,0x1000,BASE,SA,FA,6,0,0,2,6,0,0,nr,header_size,0,2,0x8160,0x200000,0x10000,0x100000,0x1000,0,16)
    dirs=[(0,0)]*16;dirs[1]=(ir,ilen);dirs[2]=(rr,len(rs));dirs[5]=(relr,len(rel));dirs[12]=(ia,len(iat));opt+=b''.join(w('II',*x) for x in dirs);assert len(opt)==240
    st=bytearray();payload=bytearray();off=header_size
    for n,r,z,raw,flags in specs:
        sz=align(len(raw),FA) if raw else 0
        st+=w('8sIIIIIIHHI',n.encode().ljust(8,b'\0'),z,r,sz,off if sz else 0,0,0,0,0,flags)
        if raw:payload.extend(raw);payload.extend(b'\0'*(sz-len(raw)));off+=sz
    h=dos+b'PE\0\0'+coff+opt+st;h=h.ljust(header_size,b'\0')
    out.write_bytes(h+payload)
    print(f'{name}: PE32+ AMD64 GUI, {out.stat().st_size:,} bytes; entry RVA {ep:#x}, IAT {ia:#x}, resource {rr:#x}')
if __name__=='__main__':
    if sys.argv[1]=='header':header()
    else:build(sys.argv[1],Path(sys.argv[2]),Path(sys.argv[3]))
