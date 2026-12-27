/* Safe native document and basic DOCX interchange. All input is parsed, never executed. */
"use strict";
const DocFiles=(()=>{
const esc=DocMind.escape, allowed=new Set('P DIV H1 H2 H3 H4 H5 H6 B STRONG I EM U S STRIKE SPAN FONT BR UL OL LI TABLE THEAD TBODY TFOOT TR TD TH BLOCKQUOTE IMG'.split(' '));
const discard=new Set('SCRIPT STYLE IFRAME OBJECT EMBED LINK META BASE SVG MATH FORM INPUT BUTTON TEXTAREA SELECT TEMPLATE AUDIO VIDEO SOURCE CANVAS'.split(' '));
const fonts=['Segoe UI','Arial','Georgia','Times New Roman','Courier New','Calibri','Aptos','Verdana'];
const fontOk=s=>fonts.find(f=>f.toLowerCase()===String(s).replace(/["']/g,'').trim().toLowerCase());
function cleanStyle(input,out){let st=input.style;if(!st)return;for(let k of ['fontWeight','fontStyle','textDecoration','textAlign','color','backgroundColor','fontFamily','fontSize']){let v=st[k];if(!v)continue;if(k==='fontWeight'&&!/^(?:bold|normal|[1-9]00)$/.test(v))continue;if(k==='fontStyle'&&!/^(normal|italic|oblique)$/.test(v))continue;if(k==='textDecoration'&&!/^(underline|line-through|none|underline line-through|line-through underline)$/.test(v))continue;if(k==='textAlign'&&!/^(left|right|center|justify)$/.test(v))continue;if((k==='color'||k==='backgroundColor')&&!/^(#[a-f\d]{3,8}|rgba?\([\d., %]+\)|[a-z]{3,15})$/i.test(v))continue;if(k==='fontFamily'){v=fontOk(v);if(!v)continue;}if(k==='fontSize'&&!/^(?:[6-9]|[1-4]\d|5[0-2])(?:\.\d+)?(?:pt|px)$/.test(v))continue;out.style[k]=v}}
function sanitize(html){if(typeof html!=='string'||html.length>12e6)throw Error('Document exceeds the preview size limit.');let t=document.createElement('template');t.innerHTML=html;let host=document.createElement('div'),nodes=0;
 function visit(node,parent,depth){if(++nodes>45000||depth>80)throw Error('Document structure exceeds the preview limit.');if(node.nodeType===3){parent.append(document.createTextNode(node.nodeValue));return}if(node.nodeType!==1)return;let tag=node.tagName.toUpperCase();if(discard.has(tag))return;if(!allowed.has(tag)){for(let c of node.childNodes)visit(c,parent,depth+1);return}
 let out=document.createElement(tag.toLowerCase());if(tag==='IMG'){let src=node.getAttribute('src')||'';if(!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(src)||src.length>4e6)return;out.setAttribute('src',src);out.alt=(node.getAttribute('alt')||'Document image').slice(0,150);parent.append(out);return}
 if(tag==='FONT'){let face=fontOk(node.getAttribute('face'));if(face)out.setAttribute('face',face);let sz=node.getAttribute('size');if(/^[1-7]$/.test(sz||''))out.setAttribute('size',sz);let c=node.getAttribute('color');if(/^#[0-9a-f]{6}$/i.test(c||''))out.setAttribute('color',c)}
 if(tag==='TD'||tag==='TH'){for(let a of ['rowspan','colspan']){let x=+node.getAttribute(a);if(Number.isInteger(x)&&x>=2&&x<=20)out.setAttribute(a,String(x))}}
 cleanStyle(node,out);for(let c of node.childNodes)visit(c,out,depth+1);parent.append(out)}
 for(let n of t.content.childNodes)visit(n,host,0);return host.innerHTML}
function toText(html){let d=document.createElement('div');d.innerHTML=sanitize(html);const walk=n=>n.nodeType===3?n.nodeValue:n.nodeType!==1?'':n.tagName==='IMG'?'[Image]':n.tagName==='BR'?'\n':Array.from(n.childNodes,walk).join('')+(/^(P|DIV|H[1-6]|LI|TR|BLOCKQUOTE)$/.test(n.tagName)?'\n':/^(TD|TH)$/.test(n.tagName)?'\t':'');return Array.from(d.childNodes,walk).join('').trim()}
function native(title,html){return JSON.stringify({format:'docmind',version:1,title:String(title).slice(0,100),html:sanitize(html)},null,2)}
function readNative(text){let o=JSON.parse(text);if(!o||o.format!=='docmind'||o.version!==1||typeof o.title!=='string'||typeof o.html!=='string')throw Error('Invalid DocMind document');return {title:o.title.slice(0,100),html:sanitize(o.html)}}
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',PKG='http://schemas.openxmlformats.org/package/2006/relationships',CT='http://schemas.openxmlformats.org/package/2006/content-types',decl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const wEsc=s=>esc(String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,''));
function rgb(v){let m=String(v||'').match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i);if(m)return m.slice(1).map(x=>Math.min(255,+x).toString(16).padStart(2,'0')).join('').toUpperCase();if(/^#[\da-f]{6}$/i.test(v||''))return v.slice(1).toUpperCase();return ''}
function props(node,st){let t=node.tagName,s=node.style||{},p={...st};if(/^(B|STRONG)$/.test(t)||s.fontWeight==='bold'||+s.fontWeight>=600)p.bold=true;if(/^(I|EM)$/.test(t)||s.fontStyle==='italic')p.italic=true;if(t==='U'||s.textDecoration?.includes('underline'))p.underline=true;if(/^(S|STRIKE)$/.test(t)||s.textDecoration?.includes('line-through'))p.strike=true;if(s.fontSize){let n=parseFloat(s.fontSize)*(s.fontSize.endsWith('px')?.75:1);if(n>=6&&n<=52)p.size=Math.round(n*2)}let face=fontOk(s.fontFamily||node.getAttribute('face'));if(face)p.font=face;if(t==='FONT'&&/^[1-7]$/.test(node.getAttribute('size')||''))p.size=[16,20,24,28,36,48,72][+node.getAttribute('size')-1];let c=rgb(s.color||node.getAttribute('color'));if(c)p.color=c;return p}
function runText(s,p){let r=(p.font?'<w:rFonts w:ascii="'+wEsc(p.font)+'" w:hAnsi="'+wEsc(p.font)+'"/>':'')+(p.bold?'<w:b/>':'')+(p.italic?'<w:i/>':'')+(p.strike?'<w:strike/>':'')+(p.color?'<w:color w:val="'+p.color+'"/>':'')+(p.size?'<w:sz w:val="'+p.size+'"/>':'')+(p.underline?'<w:u w:val="single"/>':'');return '<w:r>'+(r?'<w:rPr>'+r+'</w:rPr>':'')+'<w:t xml:space="preserve">'+wEsc(s)+'</w:t></w:r>'}
function runs(nodes,p={}){return [...nodes].map(n=>{if(n.nodeType===3)return runText(n.nodeValue,p);if(n.nodeType!==1)return '';if(n.tagName==='BR')return '<w:r><w:br/></w:r>';if(n.tagName==='IMG')return runText('[Image retained in the DocMind original]',p);return runs(n.childNodes,props(n,p))}).join('')}
// Serialize mixed flow content recursively instead of flattening structural
// descendants into text runs. In particular, a table inside a list item or
// browser-created wrapper must still produce a distinct w:tbl in the DOCX.
const blockTags=new Set(['P','H1','H2','H3','H4','H5','H6','BLOCKQUOTE','DIV','UL','OL','LI','TABLE']);
const blockSelector=[...blockTags].map(x=>x.toLowerCase()).join(',');
function paragraphMarkup(nodes,style,extra,format){
 let pPr=style||'',num=extra||'',a=format||'';
 return '<w:p>'+(pPr||num||a?'<w:pPr>'+pPr+num+a+'</w:pPr>':'')+nodes+'</w:p>'
}
function paragraph(n,extra='',inherited={}){
 let h=/^H[1-6]$/.test(n.tagName)?'<w:pStyle w:val="Heading'+n.tagName[1]+'"/>':'',a=n.style?.textAlign,align=['left','right','center','justify'].includes(a)?'<w:jc w:val="'+(a==='justify'?'both':a)+'"/>':'';
 return blocks(n.childNodes,props(n,inherited),{style:h,extra,align,empty:true})
}
function tableXml(n){
 let rows=[...n.querySelectorAll('tr')].filter(r=>r.closest('table')===n).slice(0,200);
 if(!rows.length)return '<w:p/>';
 return '<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders><w:top w:val="single" w:sz="4" w:color="B8CBE1"/><w:left w:val="single" w:sz="4" w:color="B8CBE1"/><w:bottom w:val="single" w:sz="4" w:color="B8CBE1"/><w:right w:val="single" w:sz="4" w:color="B8CBE1"/><w:insideH w:val="single" w:sz="4" w:color="B8CBE1"/><w:insideV w:val="single" w:sz="4" w:color="B8CBE1"/></w:tblBorders></w:tblPr><w:tblGrid>'+Array.from({length:Math.max(1,...rows.map(r=>r.cells.length))},()=>'<w:gridCol w:w="2000"/>').join('')+'</w:tblGrid>'+rows.map(r=>'<w:tr>'+[...r.cells].map(c=>{let content=blocks(c.childNodes,props(c,{bold:c.tagName==='TH'}),{empty:true});if(content.endsWith('</w:tbl>'))content+='<w:p/>';return '<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/></w:tcPr>'+content+'</w:tc>'}).join('')+'</w:tr>').join('')+'</w:tbl>'
}
function blocks(nodes,inherited={},options={}){
 let out='',inline=[],extra=options.extra||'';
 function flush(){if(inline.length){out+=paragraphMarkup(runs(inline,inherited),options.style,extra,options.align);inline=[];extra=''}}
 for(let n of nodes){
  if(n.nodeType===1&&(blockTags.has(n.tagName)||n.querySelector(blockSelector))){
   flush();
   if(n.tagName==='TABLE'){out+=tableXml(n);extra=''}
   else if(n.tagName==='UL'||n.tagName==='OL'){
    for(let li of n.children)if(li.tagName==='LI')out+=paragraph(li,'<w:numPr><w:ilvl w:val="0"/><w:numId w:val="'+(n.tagName==='UL'?1:2)+'"/></w:numPr>',inherited);
    extra=''
   }else if(blockTags.has(n.tagName)){out+=paragraph(n,extra,inherited);extra=''}
   else{out+=blocks(n.childNodes,props(n,inherited),{...options,extra,empty:false});extra=''}
  }else inline.push(n)
 }
 flush();if(!out&&options.empty)out=paragraphMarkup('',options.style,extra,options.align);
 return out
}
function exportDocx(html){let d=document.createElement('div');d.innerHTML=sanitize(html);let body=blocks(d.childNodes,{}, {empty:true}),entries={};
 entries['[Content_Types].xml']=decl+'<Types xmlns="'+CT+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>';
 entries['_rels/.rels']=decl+'<Relationships xmlns="'+PKG+'"><Relationship Id="rId1" Type="'+R+'/officeDocument" Target="word/document.xml"/></Relationships>';
 entries['word/_rels/document.xml.rels']=decl+'<Relationships xmlns="'+PKG+'"><Relationship Id="rId1" Type="'+R+'/styles" Target="styles.xml"/><Relationship Id="rId2" Type="'+R+'/numbering" Target="numbering.xml"/></Relationships>';
 entries['word/document.xml']=decl+'<w:document xmlns:w="'+W+'"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>';
 entries['word/styles.xml']=decl+'<w:styles xmlns:w="'+W+'"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="24"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>'+Array.from({length:6},(_,i)=>'<w:style w:type="paragraph" w:styleId="Heading'+(i+1)+'"><w:name w:val="heading '+(i+1)+'"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:outlineLvl w:val="'+i+'"/></w:pPr><w:rPr><w:b/><w:color w:val="245E9E"/><w:sz w:val="'+Math.max(24,44-i*4)+'"/></w:rPr></w:style>').join('')+'</w:styles>';
 entries['word/numbering.xml']=decl+'<w:numbering xmlns:w="'+W+'">'+[1,2].map((n)=>'<w:abstractNum w:abstractNumId="'+n+'"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="'+(n===1?'bullet':'decimal')+'"/><w:lvlText w:val="'+(n===1?'•':'%1.')+'"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>').join('')+[1,2].map(n=>'<w:num w:numId="'+n+'"><w:abstractNumId w:val="'+n+'"/></w:num>').join('')+'</w:numbering>';
 return new Blob([DocZip.zip(entries)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})}
function xml(s){if(typeof s!=='string'||/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('Unsupported document XML');let d=new DOMParser().parseFromString(s,'application/xml');if(d.querySelector('parsererror'))throw Error('Invalid document XML');return d}
const child=(n,k)=>[...(n?.children||[])].find(x=>x.namespaceURI===W&&x.localName===k), val=(n,k='val')=>n?.getAttributeNS(W,k)||'', on=n=>!!n&&!['0','false','off','none'].includes(val(n));
function readRun(r){let p=child(r,'rPr'),s=[...r.children].filter(x=>x.namespaceURI===W).map(x=>x.localName==='t'?esc(x.textContent):x.localName==='br'?'<br>':x.localName==='tab'?'&nbsp;&nbsp;&nbsp;&nbsp;':'').join('');if(on(child(p,'b')))s='<strong>'+s+'</strong>';if(on(child(p,'i')))s='<em>'+s+'</em>';if(on(child(p,'u')))s='<u>'+s+'</u>';if(on(child(p,'strike')))s='<s>'+s+'</s>';let styles=[],c=val(child(p,'color')),sz=+val(child(p,'sz')),f=fontOk(val(child(p,'rFonts'),'ascii'));if(/^[0-9a-f]{6}$/i.test(c))styles.push('color:#'+c);if(sz>=12&&sz<=104)styles.push('font-size:'+(sz/2)+'pt');if(f)styles.push('font-family:'+f);return styles.length?'<span style="'+styles.join(';')+'">'+s+'</span>':s}
function readP(n){let p=child(n,'pPr'),style=val(child(p,'pStyle')),h=/^Heading([1-6])$/i.exec(style),tag=h?'h'+h[1]:'p',a=val(child(p,'jc')),s=[...n.children].map(x=>x.namespaceURI===W&&x.localName==='r'?readRun(x):x.namespaceURI===W&&x.localName==='hyperlink'?[...x.children].filter(y=>y.localName==='r'&&y.namespaceURI===W).map(readRun).join(''):'').join('');if(child(p,'numPr'))s='• '+s;return '<'+tag+(['left','center','right','both'].includes(a)?' style="text-align:'+(a==='both'?'justify':a)+'"':'')+'>'+(s||'<br>')+'</'+tag+'>'}
function readBlocks(node,depth=0){
 if(depth>32)throw Error('Document table nesting exceeds the preview limit.');
 let html=[];
 for(let n of node.children){
  if(n.namespaceURI!==W)continue;
  if(n.localName==='p')html.push(readP(n));
  if(n.localName==='tbl'){
   let rows=[...n.children].filter(x=>x.namespaceURI===W&&x.localName==='tr').slice(0,200);
   html.push('<table><tbody>'+rows.map(row=>'<tr>'+[...row.children].filter(x=>x.namespaceURI===W&&x.localName==='tc').slice(0,30).map(c=>'<td>'+readBlocks(c,depth+1)+'</td>').join('')+'</tr>').join('')+'</tbody></table>')
  }
 }
 return html.join('')
}
async function importDocx(buffer){let files=await DocZip.unzip(buffer),d=xml(files['word/document.xml']),body=child(d.documentElement,'body');if(!body)throw Error('Missing Word document body');return sanitize(readBlocks(body))}

return {sanitize,toText,native,readNative,exportDocx,importDocx};
})();
