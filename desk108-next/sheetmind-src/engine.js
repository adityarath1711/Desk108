/* SheetMind local spreadsheet engine — original implementation, no network. */
"use strict";
const SM = (() => {
  const clone = v=>JSON.parse(JSON.stringify(v));
  const col = n=>{let s=""; for(n++;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s};
  const colNo=s=>[...s.toUpperCase()].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1;
  const addr=(r,c)=>col(c)+(r+1);
  const pos=s=>{const m=String(s).replace(/\$/g,"").toUpperCase().match(/^([A-Z]{1,3})([1-9]\d{0,5})$/);if(!m)throw Error("Invalid cell: "+s);return {r:+m[2]-1,c:colNo(m[1])}};
  const range=s=>{let a=String(s).toUpperCase().replace(/\$/g,"").split(":"); const p=pos(a[0]),q=pos(a[1]||a[0]);return {r1:Math.min(p.r,q.r),c1:Math.min(p.c,q.c),r2:Math.max(p.r,q.r),c2:Math.max(p.c,q.c)}};
  const rangeName=b=>addr(b.r1,b.c1)+(b.r1===b.r2&&b.c1===b.c2?"":":"+addr(b.r2,b.c2));
  const cells=b=>{let a=[];if((b.r2-b.r1+1)*(b.c2-b.c1+1)>50000) throw Error("Range too large for this edition.");for(let r=b.r1;r<=b.r2;r++)for(let c=b.c1;c<=b.c2;c++)a.push(addr(r,c));return a};
  const sheet=(name="Sheet 1")=>({id:"s"+Math.random().toString(36).slice(2,11),name,cells:{},styles:{},rows:100,cols:26,charts:[]});
  function sample(){
    let s=sheet("Sales overview"),i=sheet("Interest calculator");
    const data=[["Month","Units","Revenue","Expenses","Profit","Margin"],["January",120,180000,120000,"=C2-D2","=E2/C2"],["February",145,217500,138000,"=C3-D3","=E3/C3"],["March",132,198000,145000,"=C4-D4","=E4/C4"],["April",168,252000,160000,"=C5-D5","=E5/C5"],["May",190,285000,181000,"=C6-D6","=E6/C6"],["June",210,315000,195000,"=C7-D7","=E7/C7"],["Total","=SUM(B2:B7)","=SUM(C2:C7)","=SUM(D2:D7)","=SUM(E2:E7)","=E8/C8"]];
    data.forEach((row,r)=>row.forEach((v,c)=>s.cells[addr(r,c)]=String(v)));
    for(let c=0;c<6;c++){s.styles[addr(0,c)]={bold:true,fill:"#e0f4ec",color:"#075c47"};s.styles[addr(7,c)]={bold:true,fill:"#e9eef3"}}
    for(let r=1;r<8;r++){for(let c=2;c<=4;c++)s.styles[addr(r,c)]={...s.styles[addr(r,c)],format:"currency"};s.styles[addr(r,5)]={...s.styles[addr(r,5)],format:"percent"}}
    [["Metric","Value"],["Principal",100000],["Rate (% points)",8],["Years",2],["Simple interest",""],["Compound interest",""]].forEach((row,r)=>row.forEach((v,c)=>i.cells[addr(r,c)]=String(v)));
    for(let c=0;c<2;c++)i.styles[addr(0,c)]={bold:true,fill:"#e0f4ec",color:"#075c47"};
    ["B2","B5","B6"].forEach(a=>i.styles[a]={format:"currency"});
    return {version:1,title:"Sales planner",sheets:[s,i],active:s.id};
  }
  function blank(){let s=sheet();return {version:1,title:"Untitled workbook",sheets:[s],active:s.id}}
  function validateWorkbook(w){
    if(!w||!Array.isArray(w.sheets)||w.sheets.length===0||w.sheets.length>100)throw Error("Invalid workbook");
    w.title=String(w.title||"Untitled workbook").slice(0,120);let used=new Set();
    w.sheets=w.sheets.map((s,i)=>{
      let t=sheet(String(s.name||"Sheet "+(i+1)).slice(0,31)); t.id=String(s.id||t.id); if(used.has(t.id))t.id=sheet().id; used.add(t.id);
      if(s.cells&&typeof s.cells==="object") for(const [a,v] of Object.entries(s.cells)){if(/^[A-Z]{1,3}[1-9]\d{0,4}$/.test(a)&&v!=null&&String(v).length<50000)t.cells[a]=String(v)}
      if(s.styles&&typeof s.styles==="object")for(const [a,v] of Object.entries(s.styles))if(/^[A-Z]{1,3}[1-9]\d{0,4}$/.test(a)&&v&&typeof v==="object")t.styles[a]={bold:!!v.bold,italic:!!v.italic,underline:!!v.underline,fill:/^#[0-9a-f]{6}$/i.test(v.fill||"")?v.fill:undefined,color:/^#[0-9a-f]{6}$/i.test(v.color||"")?v.color:undefined,format:["general","number","currency","percent","date"].includes(v.format)?v.format:"general",align:["left","center","right"].includes(v.align)?v.align:undefined,negative:!!v.negative};
      t.rows=Math.max(100,Math.min(10000,Number(s.rows)||100));t.cols=Math.max(26,Math.min(182,Number(s.cols)||26));
      for(const a of Object.keys(t.cells)){let p=pos(a);t.rows=Math.max(t.rows,Math.min(p.r+1,10000));t.cols=Math.max(t.cols,Math.min(p.c+1,182))}
      t.charts=Array.isArray(s.charts)?s.charts.filter(c=>c&&["bar","line","pie"].includes(c.type)&&/^[A-Z]+[0-9]+:[A-Z]+[0-9]+$/.test(c.range)).slice(0,20).map(c=>({type:c.type,range:c.range,title:String(c.title||"Chart").slice(0,100)})):[];
      return t;
    }); w.active=w.sheets.some(s=>s.id===w.active)?w.active:w.sheets[0].id;return w;
  }
  const isErr=v=>typeof v==="string"&&/^#(?:DIV\/0!|VALUE!|REF!|NAME\?|NUM!|N\/A|CYCLE!|ERROR!)/.test(v);
  const scalar=v=>Array.isArray(v)?v[0]??0:v;
  const n=v=>{v=scalar(v);if(isErr(v))throw Error(v);if(v===""||v==null)return 0;if(typeof v==="boolean")return +v;let x=Number(v);if(!Number.isFinite(x))throw Error("#VALUE!");return x};
  const flat=a=>a.flat(Infinity);
  const nums=a=>flat(a).filter(x=>typeof x==="number"||typeof x==="boolean").map(n);
  const ensure=a=>{for(const x of flat(a))if(isErr(x))throw Error(x)};
  const truth=v=>typeof scalar(v)==="string"?scalar(v).toUpperCase()!=="FALSE"&&scalar(v)!=="":!!scalar(v);
  const match=(v,k)=>{let m=typeof k==="string"&&k.match(/^(>=|<=|<>|>|<|=)(.*)$/);if(m){let a=Number(v),b=Number(m[2]);if(!Number.isFinite(a)||!Number.isFinite(b)){a=String(v).toLowerCase();b=m[2].toLowerCase()}return cmp(a,b,m[1])}return String(v).toLowerCase()===String(k).toLowerCase()};
  const cmp=(a,b,o)=>{a=scalar(a);b=scalar(b);if(typeof a==="string"&&typeof b==="string"){a=a.toLowerCase();b=b.toLowerCase()}switch(o){case "=":return a===b;case "<>":return a!==b;case ">":return a>b;case "<":return a<b;case ">=":return a>=b;case "<=":return a<=b}};
  const functions={
    SUM:a=>{ensure(a);return nums(a).reduce((x,y)=>x+y,0)},AVERAGE:a=>{ensure(a);let t=nums(a);if(!t.length)throw Error("#DIV/0!");return t.reduce((x,y)=>x+y,0)/t.length},
    MIN:a=>{ensure(a);let t=nums(a);return t.length?Math.min(...t):0},MAX:a=>{ensure(a);let t=nums(a);return t.length?Math.max(...t):0},
    COUNT:a=>nums(a).length,COUNTA:a=>flat(a).filter(x=>x!==""&&x!=null).length,COUNTBLANK:a=>flat(a).filter(x=>x===""||x==null).length,
    PRODUCT:a=>{ensure(a);return nums(a).reduce((x,y)=>x*y,1)},MEDIAN:a=>{let t=nums(a).sort((x,y)=>x-y);if(!t.length)throw Error("#NUM!");return (t[(t.length-1)>>1]+t[t.length>>1])/2},
    ABS:a=>Math.abs(n(a[0])),ROUND:a=>{let p=10**n(a[1]??0);return Math.round(n(a[0])*p+Number.EPSILON)/p},ROUNDUP:a=>{let p=10**n(a[1]??0),x=n(a[0]);return Math.sign(x)*Math.ceil(Math.abs(x)*p)/p},ROUNDDOWN:a=>{let p=10**n(a[1]??0),x=n(a[0]);return Math.trunc(x*p)/p},
    SQRT:a=>Math.sqrt(n(a[0])),POWER:a=>n(a[0])**n(a[1]),MOD:a=>{if(!n(a[1]))throw Error("#DIV/0!");return ((n(a[0])%n(a[1]))+n(a[1]))%n(a[1])},INT:a=>Math.floor(n(a[0])),
    AND:a=>flat(a).every(truth),OR:a=>flat(a).some(truth),NOT:a=>!truth(a[0]),IF:a=>truth(a[0])?scalar(a[1]):scalar(a[2]??false),IFERROR:a=>isErr(scalar(a[0]))?scalar(a[1]):scalar(a[0]),
    CONCAT:a=>flat(a).join(""),CONCATENATE:a=>flat(a).join(""),LEN:a=>String(scalar(a[0])).length,UPPER:a=>String(scalar(a[0])).toUpperCase(),LOWER:a=>String(scalar(a[0])).toLowerCase(),TRIM:a=>String(scalar(a[0])).trim().replace(/\s+/g," "),LEFT:a=>String(scalar(a[0])).slice(0,n(a[1]??1)),RIGHT:a=>String(scalar(a[0])).slice(-n(a[1]??1)),MID:a=>String(scalar(a[0])).substr(n(a[1])-1,n(a[2])),
    COUNTIF:a=>flat([a[0]]).filter(v=>match(v,scalar(a[1]))).length,SUMIF:a=>flat([a[0]]).reduce((z,v,i)=>z+(match(v,scalar(a[1]))?n(flat([a[2]??a[0]])[i]):0),0),
    PMT:a=>{let r=n(a[0]),t=n(a[1]),p=n(a[2]),f=n(a[3]??0);if(!t)throw Error("#DIV/0!");return r?-(p*(1+r)**t+f)*r/((1+r)**t-1):-(p+f)/t},
    FV:a=>{let r=n(a[0]),t=n(a[1]),p=n(a[2]),pv=n(a[3]??0);return -(pv*(1+r)**t+p*(r?((1+r)**t-1)/r:t))},
    TODAY:()=>Math.floor(Date.now()/86400000)+25569,DATE:a=>Math.floor(Date.UTC(n(a[0]),n(a[1])-1,n(a[2]))/86400000)+25569,
    VLOOKUP:(a,meta)=>{throw Error("#N/A")}, // implemented with range metadata in parser
  };
  function lexer(s){
    let out=[],i=0;
    while(i<s.length){if(/\s/.test(s[i])){i++;continue}let sub=s.slice(i),m;
      if((m=sub.match(/^"((?:[^"]|"")*)"/))){out.push({t:"string",v:m[1].replace(/""/g,'"')});i+=m[0].length;continue}
      if((m=sub.match(/^'((?:[^']|'')*)'!/))){out.push({t:"sheet",v:m[1].replace(/''/g,"'")});i+=m[0].length;continue}
      if((m=sub.match(/^[A-Za-z_][A-Za-z0-9_.]*!/))){out.push({t:"sheet",v:m[0].slice(0,-1)});i+=m[0].length;continue}
      if((m=sub.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?/))){out.push({t:"number",v:Number(m[0])});i+=m[0].length;continue}
      if((m=sub.match(/^\$?[A-Za-z]{1,3}\$?[1-9]\d*(?![A-Za-z0-9_.])/))&&!/^\s*\(/.test(sub.slice(m[0].length))){out.push({t:"ref",v:m[0].replace(/\$/g,"").toUpperCase()});i+=m[0].length;continue}
      if((m=sub.match(/^[A-Za-z_][A-Za-z0-9_.]*/))){out.push({t:"id",v:m[0].toUpperCase()});i+=m[0].length;continue}
      if((m=sub.match(/^(<=|>=|<>|[+\-*/^&=<>():%,;])/))){out.push({t:m[0],v:m[0]});i+=m[0].length;continue}
      throw Error("#ERROR!");
    }out.push({t:"end"});return out;
  }
  // Only the local engine's known grammar/functions may be emitted as active XLSX formulas.
  // Unknown functions and external workbook references remain literal text on export.
  function exportableFormula(raw,w){
    if(typeof raw!=="string"||!raw.startsWith("=")||raw.length>8192)return false;
    try{const tokens=lexer(raw.slice(1));return tokens.every((t,i)=>{
      if(t.t==="id")return ["TRUE","FALSE"].includes(t.v)||Object.hasOwn(functions,t.v)&&tokens[i+1]?.t==="(";
      if(t.t==="sheet")return !/[\[\]:\\/]/.test(t.v)&&w.sheets.some(s=>s.name.toLowerCase()===t.v.toLowerCase());
      if(t.t==="ref"){const p=pos(t.v);return p.r<10000&&p.c<182;}
      return true;
    })}catch{return false;}
  }
  function safeCSV(rows){return toCSV(rows.map(row=>row.map(v=>typeof v==="string"&&/^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(v)?"'"+v:v)))}
  function calculator(w){
    let cache=new Map(),visiting=new Set();
    function get(s,a){
      a=a.toUpperCase();let key=s.id+"!"+a;if(cache.has(key))return cache.get(key);if(visiting.has(key))return "#CYCLE!";
      let v=s.cells[a]??"";if(!String(v).startsWith("=")){if(v!==""&&/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(v.trim()))return Number(v);if(/^true|false$/i.test(v)&&/^(true|false)$/i.test(v))return v.toUpperCase()==="TRUE";if(/^[-+]?\d+(?:\.\d+)?%$/.test(v))return parseFloat(v)/100;return v.startsWith("'")?v.slice(1):v}
      visiting.add(key);let result;
      try{result=scalar(parse(v.slice(1),s));if(typeof result==="number"&&!Number.isFinite(result))result="#NUM!";}catch(e){result=String(e.message).startsWith("#")?e.message:"#ERROR!"}visiting.delete(key);cache.set(key,result);return result;
    }
    function parse(s,sh){
      const ts=lexer(s);let i=0;const peek=()=>ts[i],take=()=>ts[i++],accept=t=>peek().t===t?(take(),true):false,want=t=>{if(!accept(t))throw Error("#ERROR!")};
      function attempt(fn){try{return fn()}catch(e){return String(e.message).startsWith("#")?e.message:"#ERROR!"}}
      function atom(){
        let t=take();if(t.t==="number"||t.t==="string")return t.v;if(t.t==="("){let v=expr(0);want(")");return v}
        if(t.t==="+"||t.t==="-"){let v=expr(5);return t.t==="-"?-n(v):n(v)}
        let target=sh;if(t.t==="sheet"){target=w.sheets.find(x=>x.name.toLowerCase()===t.v.toLowerCase());if(!target)throw Error("#REF!");t=take()}
        if(t.t==="ref"){if(accept(":")){let end=take();if(end.t!=="ref")throw Error("#REF!");let b=range(t.v+":"+end.v),a=cells(b).map(x=>get(target,x));Object.defineProperty(a,"width",{value:b.c2-b.c1+1});return a}return get(target,t.v)}
        if(t.t==="id"){
          if(t.v==="TRUE"||t.v==="FALSE")return t.v==="TRUE";if(!accept("("))throw Error("#NAME?");
          let a=[];if(!accept(")")){do{a.push(attempt(()=>expr(0)))}while(accept(",")||accept(";"));want(")")}
          if(t.v==="VLOOKUP"){let lookup=scalar(a[0]),table=a[1],index=n(a[2]),width=table?.width;if(!Array.isArray(table)||!width||index<1||index>width)throw Error("#REF!");if(a.length<4||truth(a[3]))throw Error("#N/A");for(let j=0;j<table.length;j+=width)if(match(table[j],lookup))return table[j+index-1];throw Error("#N/A")}
          let f=functions[t.v];if(!f)throw Error("#NAME?");return f(a);
        }throw Error("#ERROR!");
      }
      const pr={"=":1,"<>":1,"<":1,">":1,"<=":1,">=":1,"&":2,"+":3,"-":3,"*":4,"/":4,"^":6};
      function expr(min){let a=atom();while(accept("%"))a=n(a)/100;while(pr[peek().t]>=min){let o=take().t,p=pr[o],b=expr(p+(o==="^"?0:1));if(isErr(a))throw Error(a);if(isErr(b))throw Error(b);if(p===1)a=cmp(a,b,o);else if(o==="&")a=String(scalar(a))+String(scalar(b));else{let x=n(a),y=n(b);if(o==="/"&&y===0)throw Error("#DIV/0!");a=o==="+"?x+y:o==="-"?x-y:o==="*"?x*y:o==="/"?x/y:x**y}}return a}
      let result=expr(0);if(peek().t!=="end")throw Error("#ERROR!");return result;
    }
    return {get,parse};
  }
  function display(v,style={}){
    if(typeof v==="boolean")return v?"TRUE":"FALSE";if(typeof v!=="number"||!Number.isFinite(v))return String(v??"");
    if(style.format==="currency")return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(v);
    if(style.format==="percent")return new Intl.NumberFormat("en-IN",{style:"percent",maximumFractionDigits:2}).format(v);
    if(style.format==="number")return new Intl.NumberFormat("en-IN",{maximumFractionDigits:2,minimumFractionDigits:2}).format(v);
    if(style.format==="date"){try{return new Date((v-25569)*86400000).toISOString().slice(0,10)}catch{}}
    return String(Number(v.toPrecision(12)));
  }
  function parseCSV(s,delimiter){
    s=s.replace(/^\uFEFF/,"");delimiter=delimiter||(s.split(/\r?\n/)[0].includes("\t")?"\t":",");let rows=[],row=[],v="",q=false;
    for(let i=0;i<s.length;i++){let c=s[i];if(q){if(c==='"'&&s[i+1]==='"'){v+='"';i++}else if(c==='"')q=false;else v+=c}else if(c==='"'&&v==="")q=true;else if(c===delimiter){row.push(v);v=""}else if(c==="\n"||c==="\r"){if(c==="\r"&&s[i+1]==="\n")i++;row.push(v);rows.push(row);row=[];v=""}else v+=c}
    if(v||row.length||!rows.length){row.push(v);rows.push(row)}return rows;
  }
  function toCSV(rows){return rows.map(r=>r.map(v=>{v=String(v??"");return /[",\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(",")).join("\r\n")}
  function bounds(s){let r=0,c=0;for(let a of Object.keys(s.cells)){if(s.cells[a]==="")continue;let p=pos(a);r=Math.max(r,p.r);c=Math.max(c,p.c)}return {r1:0,c1:0,r2:r,c2:c}}
  function set(s,a,v){let p=pos(a);if(p.r>=10000||p.c>=182)throw Error("Cell exceeds this edition’s 10,000 × 182 limit.");s.rows=Math.max(s.rows,p.r+1);s.cols=Math.max(s.cols,p.c+1);if(v==="")delete s.cells[a];else s.cells[a]=String(v)}
  return {clone,col,colNo,addr,pos,range,rangeName,cells,sheet,sample,blank,validateWorkbook,calculator,display,parseCSV,toCSV,safeCSV,exportableFormula,bounds,set,isErr,functions};
})();
if(typeof module!=="undefined")module.exports=SM;
