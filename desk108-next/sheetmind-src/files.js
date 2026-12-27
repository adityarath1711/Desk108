/* Minimal OOXML workbook interchange. ZIP store writer; ZIP reader supports store and deflate. */
"use strict";
const Files=(()=>{
 const enc=new TextEncoder(),dec=new TextDecoder(),xml=s=>String(s??"").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
 const ns="http://schemas.openxmlformats.org/spreadsheetml/2006/main",rn="http://schemas.openxmlformats.org/officeDocument/2006/relationships",pkg="http://schemas.openxmlformats.org/package/2006/relationships",ct="http://schemas.openxmlformats.org/package/2006/content-types";
 const decl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const crcTable=Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0});
 const crc=a=>{let c=0xffffffff;for(let v of a)c=crcTable[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0};
 function zip(entries){let pieces=[],central=[],off=0,total=0;for(let [name,val] of Object.entries(entries)){let n=enc.encode(name),d=typeof val==="string"?enc.encode(val):val,l=new Uint8Array(30+n.length),v=new DataView(l.buffer),c=new Uint8Array(46+n.length),u=new DataView(c.buffer),check=crc(d);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,check,true);v.setUint32(18,d.length,true);v.setUint32(22,d.length,true);v.setUint16(26,n.length,true);l.set(n,30);u.setUint32(0,0x02014b50,true);u.setUint16(4,20,true);u.setUint16(6,20,true);u.setUint16(8,0x800,true);u.setUint32(16,check,true);u.setUint32(20,d.length,true);u.setUint32(24,d.length,true);u.setUint16(28,n.length,true);u.setUint32(42,off,true);c.set(n,46);pieces.push(l,d);central.push(c);off+=l.length+d.length;total+=c.length}let end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,central.length,true);v.setUint16(10,central.length,true);v.setUint32(12,total,true);v.setUint32(16,off,true);return new Blob([...pieces,...central,end],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})}
 // Limit actual decompressed output, not just attacker-controlled ZIP directory sizes.
 async function unzip(buffer){
   const b=new Uint8Array(buffer),v=new DataView(buffer);if(b.length<22||b.length>35e6)throw Error("Invalid or oversized ZIP workbook");
   let end=b.length-22,lower=Math.max(0,b.length-65557);
   while(end>=lower&&(v.getUint32(end,true)!==0x06054b50||end+22+v.getUint16(end+20,true)!==b.length))end--;
   if(end<lower)throw Error("Invalid ZIP workbook");
   const count=v.getUint16(end+10,true),dirSize=v.getUint32(end+12,true),dirStart=v.getUint32(end+16,true);
   if(v.getUint16(end+4,true)||v.getUint16(end+6,true)||v.getUint16(end+8,true)!==count||count>2000||dirStart+dirSize!==end)throw Error("Unsupported ZIP directory");
   let p=dirStart,total=0,files=Object.create(null);
   for(let i=0;i<count;i++){
     if(p+46>end||v.getUint32(p,true)!==0x02014b50)throw Error("Invalid ZIP directory");
     const flags=v.getUint16(p+8,true),method=v.getUint16(p+10,true),check=v.getUint32(p+16,true),size=v.getUint32(p+20,true),len=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),extra=v.getUint16(p+30,true),comment=v.getUint16(p+32,true),off=v.getUint32(p+42,true);
     if(!nl||p+46+nl+extra+comment>end||flags&1||len>20e6||(total+=len)>70e6)throw Error("Unsupported or oversized ZIP entry");
     const name=dec.decode(b.subarray(p+46,p+46+nl));p+=46+nl+extra+comment;
     if(name.startsWith("/")||name.includes("\\")||name.includes("\0")||name.split("/").some(x=>x===".."||x===".")||Object.hasOwn(files,name))throw Error("Invalid or duplicate ZIP entry name");
     if(off+30>dirStart||v.getUint32(off,true)!==0x04034b50||v.getUint16(off+8,true)!==method||v.getUint16(off+6,true)&1)throw Error("Invalid ZIP entry");
     const localNameLen=v.getUint16(off+26,true),start=off+30+localNameLen+v.getUint16(off+28,true);
     if(start+size>dirStart||dec.decode(b.subarray(off+30,off+30+localNameLen))!==name)throw Error("Invalid ZIP entry bounds");
     let data=b.subarray(start,start+size);
     if(method===8){const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();const chunks=[];let actual=0;
       try{for(;;){const {done,value}=await reader.read();if(done)break;actual+=value.byteLength;if(actual>len||actual>20e6){await reader.cancel();throw Error("ZIP decompression exceeds limit")}chunks.push(value)}}finally{reader.releaseLock()}
       data=new Uint8Array(actual);let at=0;for(const chunk of chunks){data.set(chunk,at);at+=chunk.byteLength}
     }else if(method!==0)throw Error("Unsupported ZIP compression");
     if(data.length!==len||crc(data)!==check)throw Error("ZIP entry integrity check failed");files[name]=dec.decode(data);
   }
   if(p!==end)throw Error("Invalid ZIP directory length");return files;
 }

 function exportXlsx(w){
   const calc=SM.calculator(w),entries={},styleMap=new Map([["general",0],["number",1],["currency",2],["percent",3],["date",4]]),names=new Set(),sheetNames=w.sheets.map((s,i)=>{let n=s.name.replace(/[\\/\?\*\[\]:]/g,"-").slice(0,31)||"Sheet "+(i+1);if(names.has(n.toLowerCase()))n=n.slice(0,26)+" "+(i+1);names.add(n.toLowerCase());return n});
   entries["[Content_Types].xml"]=decl+'<Types xmlns="'+ct+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+w.sheets.map((s,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join("")+'</Types>';
   entries["_rels/.rels"]=decl+'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rn+'/officeDocument" Target="xl/workbook.xml"/></Relationships>';
   entries["xl/workbook.xml"]=decl+'<workbook xmlns="'+ns+'" xmlns:r="'+rn+'"><sheets>'+sheetNames.map((name,i)=>'<sheet name="'+xml(name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join("")+'</sheets><calcPr calcMode="auto" fullCalcOnLoad="1"/></workbook>';
   entries["xl/_rels/workbook.xml.rels"]=decl+'<Relationships xmlns="'+pkg+'">'+w.sheets.map((s,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rn+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join("")+'<Relationship Id="rIdStyles" Type="'+rn+'/styles" Target="styles.xml"/></Relationships>';
   const fonts=[{bold:false,italic:false,underline:false,color:"000000"}],fills=["none","gray125"],xfs=[];const styleIds=new Map();
   const styleIndex=st=>{st=st||{};let f={bold:!!st.bold,italic:!!st.italic,underline:!!st.underline,color:(st.color||"#000000").slice(1).toUpperCase()},fk=JSON.stringify(f),fi=fonts.findIndex(x=>JSON.stringify(x)===fk);if(fi<0){fi=fonts.length;fonts.push(f)}let fill=st.fill?st.fill.slice(1).toUpperCase():"none",fl=fills.indexOf(fill);if(fl<0){fl=fills.length;fills.push(fill)}let fmt=[0,4,164,10,14][styleMap.get(st.format)||0],key=JSON.stringify([fi,fl,fmt,st.align||""]);if(!styleIds.has(key)){styleIds.set(key,xfs.length);xfs.push({fi,fl,fmt,align:st.align})}return styleIds.get(key)};
   styleIndex({});
   w.sheets.forEach((s,i)=>{let rows=new Map();for(let a of new Set([...Object.keys(s.cells),...Object.keys(s.styles)])){let p=SM.pos(a);if(!rows.has(p.r))rows.set(p.r,[]);rows.get(p.r).push([a,p.c])}
     let data=[...rows.entries()].sort((a,b)=>a[0]-b[0]).map(([r,arr])=>'<row r="'+(r+1)+'">'+arr.sort((a,b)=>a[1]-b[1]).map(([a])=>{let raw=s.cells[a]??"",v=calc.get(s,a),si=styleIndex(s.styles[a]),base='<c r="'+a+'" s="'+si+'"';if(raw.startsWith("=")&&!SM.exportableFormula(raw,w)){return base+' t="inlineStr"><is><t xml:space="preserve">'+xml(raw)+'</t></is></c>'}if(raw.startsWith("=")){let type=typeof v==="boolean"?' t="b"':SM.isErr(v)?' t="e"':typeof v==="string"?' t="str"':"";return base+type+'><f>'+xml(raw.slice(1))+'</f><v>'+xml(typeof v==="boolean"?+v:v)+'</v></c>'}if(typeof v==="number")return base+'><v>'+v+'</v></c>';if(typeof v==="boolean")return base+' t="b"><v>'+Number(v)+'</v></c>';return base+' t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>'}).join("")+'</row>').join("");entries["xl/worksheets/sheet"+(i+1)+".xml"]=decl+'<worksheet xmlns="'+ns+'"><sheetData>'+data+'</sheetData></worksheet>'});
   entries["xl/styles.xml"]=decl+'<styleSheet xmlns="'+ns+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;₹&quot; #,##0.00"/></numFmts><fonts count="'+fonts.length+'">'+fonts.map(f=>'<font>'+(f.bold?'<b/>':'')+(f.italic?'<i/>':'')+(f.underline?'<u/>':'')+'<sz val="11"/><color rgb="FF'+f.color+'"/><name val="Calibri"/></font>').join("")+'</fonts><fills count="'+fills.length+'">'+fills.map(f=>f==="none"||f==="gray125"?'<fill><patternFill patternType="'+f+'"/></fill>':'<fill><patternFill patternType="solid"><fgColor rgb="FF'+f+'"/><bgColor indexed="64"/></patternFill></fill>').join("")+'</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="'+xfs.length+'">'+xfs.map(x=>'<xf numFmtId="'+x.fmt+'" fontId="'+x.fi+'" fillId="'+x.fl+'" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"'+(x.align?' applyAlignment="1"><alignment horizontal="'+x.align+'"/></xf>':'/>')).join("")+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
   return zip(entries)
 }
 const parse=x=>{if(/<!DOCTYPE|<!ENTITY/i.test(x))throw Error("XML document type declarations are not supported");let d=new DOMParser().parseFromString(x,"application/xml");if(d.querySelector("parsererror"))throw Error("Invalid workbook XML");return d};
 const all=(x,name)=>[...x.getElementsByTagNameNS("*",name)],first=(x,name)=>all(x,name)[0],str=x=>all(x,"t").map(t=>t.textContent).join("");
 async function importXlsx(buffer,title){
   const files=await unzip(buffer);if(!files["xl/workbook.xml"]||!files["xl/_rels/workbook.xml.rels"])throw Error("Missing XLSX workbook");
   const book=parse(files["xl/workbook.xml"]),rel=parse(files["xl/_rels/workbook.xml.rels"]),links=Object.create(null);all(rel,"Relationship").forEach(r=>{let target=r.getAttribute("Target");if(!target||r.getAttribute("TargetMode")==="External"||target.includes(":")||target.includes("\\")||target.split("/").includes(".."))return;links[r.getAttribute("Id")]=target.startsWith("/")?target.slice(1):"xl/"+target});
   const shared=files["xl/sharedStrings.xml"]?all(parse(files["xl/sharedStrings.xml"]),"si").map(str):[];
   let styles=[];if(files["xl/styles.xml"]){let st=parse(files["xl/styles.xml"]),fmts={};all(st,"numFmt").forEach(e=>fmts[e.getAttribute("numFmtId")]=e.getAttribute("formatCode"));let xfs=first(st,"cellXfs"),fonts=first(st,"fonts"),fills=first(st,"fills");if(xfs)styles=[...xfs.children].map(x=>{let f=fonts?.children[+x.getAttribute("fontId")||0],fi=fills?.children[+x.getAttribute("fillId")||0],num=+x.getAttribute("numFmtId"),format=[9,10].includes(num)||/%/.test(fmts[num]||"")?"percent":(num>=14&&num<=22)?"date":/[₹$€£]/.test(fmts[num]||"")?"currency":num!==0?"number":"general",color=f&&first(f,"color")?.getAttribute("rgb"),fill=fi&&first(fi,"fgColor")?.getAttribute("rgb");return {bold:!!(f&&first(f,"b")),italic:!!(f&&first(f,"i")),underline:!!(f&&first(f,"u")),color:color?"#"+color.slice(-6):undefined,fill:fill?"#"+fill.slice(-6):undefined,format,align:first(x,"alignment")?.getAttribute("horizontal")}})}
   let sheets=all(book,"sheet").slice(0,100).map(el=>{let s=SM.sheet(el.getAttribute("name")),id=el.getAttributeNS(rn,"id")||el.getAttribute("r:id"),path=links[id];if(!files[path])return s;let d=parse(files[path]);all(d,"c").forEach(c=>{let a=c.getAttribute("r");if(!a)return;let p=SM.pos(a);if(p.r>=10000||p.c>=182)return;let f=first(c,"f"),v=first(c,"v")?.textContent??"",t=c.getAttribute("t");let value=f?.textContent?"="+f.textContent:t==="s"?shared[+v]??"":t==="inlineStr"?str(c):t==="b"?(v==="1"?"TRUE":"FALSE"):v;SM.set(s,a,value);let st=styles[+c.getAttribute("s")];if(st)s.styles[a]=st});return s});
   return SM.validateWorkbook({version:1,title,sheets,active:sheets[0]?.id})
 }
 return {exportXlsx,importXlsx,zip,unzip};
})();
