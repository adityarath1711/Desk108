"use strict";
(()=>{
const $=id=>document.getElementById(id),editor=$('editor'),title=$('title'),storageKey='docmind.local.v1',SAFE_MAX=12e6;
const demo='<h1>Project proposal</h1><p><strong>Prepared for:</strong> [Client / organisation] &nbsp; • &nbsp; <strong>Version:</strong> Draft</p><h2>Overview</h2><p>This proposal outlines a structured approach for planning, delivering and reviewing a new project. The goal is to establish a clear scope, responsibilities and measurable outcomes.</p><h2>Objectives</h2><ul><li>Agree on project goals and success criteria.</li><li>Define the deliverables, responsibilities and timeline.</li><li>Review progress and resolve open decisions.</li></ul><h2>Delivery plan</h2><table><thead><tr><th>Phase</th><th>Deliverable</th><th>Status</th></tr></thead><tbody><tr><td>Discovery</td><td>Requirements and scope</td><td>Planned</td></tr><tr><td>Execution</td><td>Project deliverables</td><td>Planned</td></tr><tr><td>Review</td><td>Final acceptance</td><td>Planned</td></tr></tbody></table><h2>Next steps</h2><p>Confirm the scope and agree on the delivery plan with the project stakeholders.</p>';
let savedRange=null,revision=0,pending=null,history=[],historyAt=-1,savingTimer,toastTimer,dirty=false,findOffset=0,storageBlocked=false,selectionText='';
const fileMenu=$('fileMenu');let snapshot=()=>({title:title.value.trim()||'Untitled document',html:editor.innerHTML});
function toast(msg){clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,5000)}
function status(msg){$('saveState').textContent=msg;$('savedFooter').textContent=msg}
function safeSnapshot(){return {title:title.value.trim()||'Untitled document',html:DocFiles.sanitize(editor.innerHTML)}}
function persist(){clearTimeout(savingTimer);try{let s=safeSnapshot();localStorage.setItem(storageKey,DocFiles.native(s.title,s.html));storageBlocked=false;status('Saved on device · export for backup')}catch(e){storageBlocked=true;status('Local save unavailable — export a backup')}}
function remember(){let s=window.getSelection();if(s?.rangeCount){let r=s.getRangeAt(0);if(editor.contains(r.commonAncestorContainer)){savedRange=r.cloneRange();selectionText=s.toString();$('context').textContent=selectionText?'● '+DocMind.wordCount(selectionText)+' selected words':'● Working with your document'}}}
document.addEventListener('selectionchange',remember);
function restore(r=savedRange){editor.focus();let sel=window.getSelection();sel.removeAllRanges();if(r&&editor.contains(r.commonAncestorContainer)){sel.addRange(r);return}let end=document.createRange();end.selectNodeContents(editor);end.collapse(false);sel.addRange(end)}
function update(){let s=editor.innerText||'',w=DocMind.wordCount(s);$('counts').textContent=w+' word'+(w===1?'':'s');$('charCount').textContent=s.length+' characters';let list=$('outlineList');list.replaceChildren();[...editor.querySelectorAll('h1,h2,h3,h4,h5,h6')].slice(0,80).forEach((h,i)=>{let b=document.createElement('button');b.className=(i===0?'active ':'')+(h.tagName==='H1'?'h1':h.tagName==='H2'?'h2':'h3');b.textContent=h.textContent.slice(0,65)||'Heading';b.onclick=()=>h.scrollIntoView({block:'center',behavior:'smooth'});list.append(b)});if(!list.children.length){const p=document.createElement('p');p.className='help';p.textContent='No headings yet.';list.append(p)}}
function checkpoint(){let s=snapshot();if(s.html.length>SAFE_MAX){status('Large document — save an export now');return}if(history[historyAt]?.title===s.title&&history[historyAt]?.html===s.html)return;history=history.slice(0,historyAt+1);history.push(s);while(history.length>25||history.reduce((n,x)=>n+x.html.length,0)>20e6&&history.length>1)history.shift();historyAt=history.length-1}
function changed(){revision++;dirty=true;checkpoint();update();clearTimeout(savingTimer);savingTimer=setTimeout(persist,300);status('Saving on device…')}
function setDoc(s,{resetHistory=false}={}){editor.innerHTML=DocFiles.sanitize(s.html)||'<p><br></p>';title.value=s.title;savedRange=null;selectionText='';pending=null;$('result').replaceChildren();if(resetHistory){history=[];historyAt=-1;checkpoint()}revision++;update();persist()}
function historyMove(step){let n=historyAt+step;if(n<0||n>=history.length)return;historyAt=n;let s=history[n];setDoc(s);dirty=true;toast(step<0?'Undone':'Redone')}
function command(cmd,val=null,range=savedRange){restore(range);document.execCommand(cmd,false,val);remember();changed()}
function insert(html,atEnd=false,range=savedRange){
 let clean=DocFiles.sanitize(html),template=document.createElement('template');template.innerHTML=clean;
 // Insert tables as independent document blocks. Browser insertHTML can nest a
 // table in the preceding list item when the caret is at the document end.
 // Appended assistant summaries/revisions also remain separate top-level blocks.
 if(atEnd||template.content.firstElementChild?.tagName==='TABLE'){
  let before=null;
  if(!atEnd&&range&&editor.contains(range.endContainer)){
   if(range.endContainer===editor)before=editor.childNodes[range.endOffset]||null;
   else{let top=range.endContainer;while(top.parentNode!==editor)top=top.parentNode;before=top.nextSibling}
  }
  let last=template.content.lastChild;
  if(!last)return;
  editor.insertBefore(template.content,before);
  const caret=document.createRange();caret.setStartAfter(last);caret.collapse(true);restore(caret);remember();changed();return
 }
 restore(range);document.execCommand('insertHTML',false,clean);remember();changed()
}
function filename(ext){return (title.value.trim()||'Untitled document').replace(/[<>:"/\\|?*\u0000-\u001f]/g,'-').slice(0,80)+ext}
function download(blob,ext){let u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=filename(ext);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)}
function nativeSave(){let s=safeSnapshot();download(new Blob([DocFiles.native(s.title,s.html)],{type:'application/json'}),'.docmind');dirty=false;persist();toast('Native document saved.')}
function dialog(name,description,fields=[]){return new Promise(resolve=>{let d=$('dialog'),body=$('dialogBody');$('dialogTitle').textContent=name;body.replaceChildren();let p=document.createElement('p');p.textContent=description;body.append(p);for(let f of fields){let l=document.createElement('label'),input=document.createElement('input');input.id='field-'+f.id;input.value=f.value||'';input.type=f.type||'text';if(f.type==='number'){input.min=f.min;input.max=f.max}l.htmlFor=input.id;l.textContent=f.label;body.append(l,input)}d.returnValue='cancel';d.addEventListener('close',()=>resolve(d.returnValue==='ok'?Object.fromEntries(fields.map(f=>[f.id,$('field-'+f.id).value])):null),{once:true});d.showModal()})}
async function maybeReplace(){return !dirty||!!await dialog('Replace current document?','The current document will be replaced. Export a .docmind backup first if you need to preserve it.')}
async function openFile(f){if(!f)return;if(f.size>35e6){toast('File exceeds 35 MB import limit.');return}try{if(!await maybeReplace())return;let ext=f.name.split('.').pop().toLowerCase(),name=f.name.replace(/\.[^.]*$/,'').slice(0,100),data;
if(ext==='docx'){data={title:name,html:await DocFiles.importDocx(await f.arrayBuffer())};toast('Basic DOCX imported; advanced formatting and images may be omitted.')}
else if(ext==='docmind')data=DocFiles.readNative(await f.text());else if(ext==='txt')data={title:name,html:(await f.text()).split(/\r?\n/).map(x=>'<p>'+DocMind.escape(x)+'</p>').join('')};else if(ext==='html'||ext==='htm')data={title:name,html:DocFiles.sanitize(await f.text())};else throw Error('Unsupported document format');
setDoc(data,{resetHistory:true});dirty=false;if(ext!=='docx')toast('Document opened locally.')}catch(e){toast(e.message||'Could not open document.')}}
async function action(name){fileMenu.hidden=true;$('fileBtn').setAttribute('aria-expanded','false');try{
if(name==='new'||name==='demo'){if(!await maybeReplace())return;setDoc({title:name==='demo'?'Project proposal':'Untitled document',html:name==='demo'?demo:'<p><br></p>'},{resetHistory:true});dirty=false;restore()}
else if(name==='open')$('openInput').click();
else if(name==='native')nativeSave();
else if(name==='docx'){if(!await dialog('Export basic Word document','DOCX exchange preserves basic text, headings, lists, tables and common run formatting. Images, advanced formatting and layouts may be lost. Keep a .docmind backup.'))return;download(DocFiles.exportDocx(editor.innerHTML),'.docx');toast('Basic DOCX exported.')}
else if(name==='txt'){download(new Blob([DocFiles.toText(editor.innerHTML)],{type:'text/plain;charset=utf-8'}),'.txt');toast('Text exported.')}
else if(name==='html'){let s=safeSnapshot(),html='<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; style-src &apos;unsafe-inline&apos;; img-src data:"><title>'+DocMind.escape(s.title)+'</title><style>body{font:16px/1.6 Arial,sans-serif;max-width:800px;margin:40px auto;padding:24px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccd5e2;padding:8px}img{max-width:100%;height:auto}</style></head><body>'+s.html+'</body></html>';download(new Blob([html],{type:'text/html;charset=utf-8'}),'.html');toast('Static HTML exported.')}
else if(name==='print')window.print();else if(name==='undo')historyMove(-1);else if(name==='redo')historyMove(1);
else if(name==='find'){$('findbar').hidden=false;$('findText').focus();findOffset=0}
else if(name==='table'){let r=savedRange?.cloneRange(),v=await dialog('Insert table','Choose the number of rows and columns.',[{id:'rows',label:'Rows',value:'3',type:'number',min:1,max:30},{id:'cols',label:'Columns',value:'3',type:'number',min:1,max:10}]);if(!v)return;let p=DocMind.plan('Create a '+v.rows+' x '+v.cols+' table','','');if(p.error)throw Error(p.error);insert(p.html,false,r)}
else if(name==='image')$('imageInput').click();
else if(name==='help')await dialog('About DocMind AI 0.1','Local document editor and rules-based writing assistant. No external AI API. Save .docmind to retain your work; basic DOCX interchange is not full Word compatibility. Support: support@mailmindai.online. Keyboard: Ctrl+S save, Ctrl+Z undo, Ctrl+Y redo, Ctrl+F find.');
}catch(e){toast(e.message||'Action failed.')}}
function proposal(q){remember();let selection=selectionText,plan=DocMind.plan(q,selection,editor.innerText||'');pending=null;let result=$('result');result.replaceChildren();let box=document.createElement('div');box.className='preview';let label=document.createElement('strong');label.textContent=plan.error?'Try another request':plan.info?'DocMind help':plan.label;box.append(label);let txt=document.createElement('div');txt.className='text';txt.textContent=plan.error||plan.info||(plan.html?DocFiles.toText(plan.html):plan.note||'');box.append(txt);
if(plan.note&&plan.html){let note=document.createElement('p');note.textContent=plan.note;box.append(note)}
if(plan.kind){pending={plan,revision,range:savedRange?.cloneRange()};let actions=document.createElement('div');actions.className='preview-actions';let apply=document.createElement('button');apply.className='primary';apply.id='applyAction';apply.textContent='Apply action';apply.onclick=()=>{let p=pending;if(!p||p.revision!==revision){toast('Document changed. Preview the request again.');return}pending=null;try{if(p.plan.kind==='format')command(p.plan.command,p.plan.value,p.range);else insert(p.plan.html,p.plan.kind==='insertEnd'||p.plan.kind==='appendRevision',p.range);box.replaceChildren();let ok=document.createElement('strong');ok.textContent='✓ '+p.plan.label+' completed';box.append(ok);toast('Action applied. Undo is available.')}catch(e){toast(e.message)}};let cancel=document.createElement('button');cancel.className='secondary';cancel.textContent='Dismiss';cancel.onclick=()=>{pending=null;result.replaceChildren()};actions.append(apply,cancel);box.append(actions)}
result.append(box);box.scrollIntoView({block:'nearest'})}
$('ask').addEventListener('submit',e=>{e.preventDefault();proposal($('prompt').value)});
document.querySelectorAll('[data-prompt]').forEach(b=>b.onclick=()=>{$('prompt').value=b.dataset.prompt;proposal(b.dataset.prompt)});
document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>action(b.dataset.action));
document.querySelectorAll('[data-cmd]').forEach(b=>{b.addEventListener('mousedown',e=>e.preventDefault());b.onclick=()=>command(b.dataset.cmd)});
for(let [id,c] of [['style','formatBlock'],['font','fontName'],['size','fontSize'],['color','foreColor']])$(id).addEventListener('change',()=>command(c,$(id).value));
$('fileBtn').onclick=()=>{fileMenu.hidden=!fileMenu.hidden;$('fileBtn').setAttribute('aria-expanded',String(!fileMenu.hidden))};
document.addEventListener('click',e=>{if(!fileMenu.contains(e.target)&&e.target!==$('fileBtn'))fileMenu.hidden=true});
$('saveBtn').onclick=nativeSave;
$('openInput').onchange=e=>{let f=e.target.files[0];e.target.value='';openFile(f)};
$('imageInput').onchange=async e=>{let f=e.target.files[0],r=savedRange?.cloneRange();e.target.value='';if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>2e6){toast('Select PNG, JPEG or WebP under 2 MB.');return}try{let buf=new Uint8Array(await f.arrayBuffer()),valid=(f.type==='image/png'&&buf[0]===137&&buf[1]===80&&buf[2]===78&&buf[3]===71)||(f.type==='image/jpeg'&&buf[0]===255&&buf[1]===216)||(f.type==='image/webp'&&String.fromCharCode(...buf.slice(0,4))==='RIFF'&&String.fromCharCode(...buf.slice(8,12))==='WEBP');if(!valid)throw Error('Image format does not match file data.');let read=new FileReader();read.onload=()=>insert('<img src="'+read.result+'" alt="'+DocMind.escape(f.name)+'"><p><br></p>',false,r);read.onerror=()=>toast('Unable to read image');read.readAsDataURL(f)}catch(e){toast(e.message)}};
editor.addEventListener('input',changed);editor.addEventListener('paste',e=>{e.preventDefault();try{let html=e.clipboardData.getData('text/html'),txt=e.clipboardData.getData('text/plain');insert(html?DocFiles.sanitize(html):DocMind.escape(txt).replace(/\r?\n/g,'<br>'))}catch(err){toast(err.message)}});editor.addEventListener('drop',e=>{e.preventDefault();toast('Use File → Open or Insert Image to add files safely.')});editor.addEventListener('dragover',e=>e.preventDefault());
title.addEventListener('input',changed);title.addEventListener('change',persist);
function toggleSide(){let a=$('assistant');a.classList.toggle('closed');if(innerWidth>780){a.hidden=a.classList.contains('closed');document.querySelector('.shell').style.gridTemplateColumns=a.hidden?(innerWidth>1150?'200px minmax(0,1fr)':'1fr'):''}else a.hidden=false}
$('assistantToggle').onclick=toggleSide;$('hideAssistant').onclick=toggleSide;$('closeAssistant').onclick=toggleSide;
$('findClose').onclick=()=>{$('findbar').hidden=true};
$('findText').oninput=()=>findOffset=0;
function textNodes(){let w=document.createTreeWalker(editor,NodeFilter.SHOW_TEXT),a=[];while(w.nextNode())a.push(w.currentNode);return a}
$('findNext').onclick=()=>{let term=$('findText').value;if(!term)return;let nodes=textNodes(),hits=[];for(let n of nodes){let i=0;while((i=n.nodeValue.toLowerCase().indexOf(term.toLowerCase(),i))!==-1){hits.push({n,i});i+=term.length}}if(!hits.length){$('findStatus').textContent='No matches';return}let h=hits[findOffset++%hits.length],r=document.createRange();r.setStart(h.n,h.i);r.setEnd(h.n,h.i+term.length);restore(r);remember();h.n.parentElement.scrollIntoView({block:'center'});$('findStatus').textContent=hits.length+' match(es)'};
$('replaceAll').onclick=async()=>{let term=$('findText').value,replace=$('replaceText').value;if(!term)return;let ok=await dialog('Replace all matches?','Matches within individual text runs will be replaced. You can undo the change.');if(!ok)return;let n=0;for(let t of textNodes()){let s=t.nodeValue,newText='',at=0,i;while((i=s.toLowerCase().indexOf(term.toLowerCase(),at))!==-1){newText+=s.slice(at,i)+replace;at=i+term.length;n++}t.nodeValue=newText+s.slice(at)}$('findStatus').textContent=n+' replaced';changed()};
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey))return;let key=e.key.toLowerCase();if(key==='s'){e.preventDefault();nativeSave()}else if(key==='f'){e.preventDefault();action('find')}else if(key==='z'&&editor.contains(document.activeElement)){e.preventDefault();historyMove(e.shiftKey?1:-1)}else if(key==='y'&&editor.contains(document.activeElement)){e.preventDefault();historyMove(1)}});
window.addEventListener('pagehide',persist);
try{let existing=localStorage.getItem(storageKey);setDoc(existing?DocFiles.readNative(existing):{title:'Project proposal',html:demo},{resetHistory:true})}catch{setDoc({title:'Project proposal',html:demo},{resetHistory:true})}
dirty=false;
})();
