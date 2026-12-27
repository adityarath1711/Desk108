/* Local domain-specific language interpreter. Plans only; UI explicitly applies plans. */
"use strict";
const Mind = (()=>{
 const R=/\b[A-Z]{1,3}[1-9]\d{0,4}(?::[A-Z]{1,3}[1-9]\d{0,4})?\b/gi;
 const refs=q=>[...q.matchAll(R)].map(m=>m[0].toUpperCase());
 const selName=b=>SM.rangeName(b);
 const single=r=>r&&!r.includes(":");
 const targetFrom=q=>{let m=q.match(/\b(?:in(?:to)?|to|at|put(?: it| the result)? in|write(?: it| the result)? in|output(?: to)?|place(?: it)? in|result(?: in)?|store(?: in)?)\s+(?:cell(?:s)?\s+)?([A-Z]{1,3}[1-9]\d{0,4}(?::[A-Z]{1,3}[1-9]\d{0,4})?)\b/gi);return m?refs(m.at(-1))[0]:null};
 function output(title,desc,ops){return {title,desc,ops}}
 function error(message){return {error:message}}
 const help="I work only with SheetMind workbooks, cells and spreadsheet operations. Select a range or give cell references. Try “Sum C2:C7 in C9”, “Calculate simple interest using B2, B3 and B4 in B5”, “Highlight negative values in E2:E7”, or “Create a bar chart from A1:C7”.";
 function plan(q,wb,s,b){
   q=q.trim();if(!q)return error("Type a request first.");let z=q.toLowerCase(),a=refs(q),t=targetFrom(q),selection=selName(b);
   let sources=a.slice();if(t){let idx=sources.lastIndexOf(t);if(idx>=0)sources.splice(idx,1)}
   const source=sources[0]||a[0]||selection;
   const write=(formula,where=t,format)=>{if(!where||!single(where))return error("Which single cell should receive the result? Specify it, for example “in B5”.");const p=SM.pos(where);if(p.r>=10000||p.c>=182)return error("Destination is beyond this edition’s worksheet limit.");return output("Write calculation",where+" will contain "+formula,[{type:"write",values:{[where]:formula}},...(format?[{type:"style",range:where,style:{format}}]:[])])};
   const rowwise=(src,dest,fn,format)=>{if(!dest)return error("Specify the destination, such as “in E2:E7”.");let sr=SM.range(src),dr=SM.range(dest);if(sr.c1!==sr.c2||dr.c1!==dr.c2)return error("Use a single-column source and destination.");if(single(dest))dr.r2=dr.r1+sr.r2-sr.r1;if(dr.r2-dr.r1!==sr.r2-sr.r1)return error("The source and destination must contain the same number of rows.");let vals={};for(let r=0;r<=sr.r2-sr.r1;r++){let da=SM.addr(dr.r1+r,dr.c1);vals[da]=fn(SM.addr(sr.r1+r,sr.c1),r)}return output("Fill "+SM.rangeName(dr),Object.keys(vals).length+" linked formulas will recalculate when inputs change.",[{type:"write",values:vals},...(format?[{type:"style",range:SM.rangeName(dr),style:{format}}]:[])])};
   if(/\b(?:help|what can you do|supported|how (?:do|can|to)|where (?:do|can)|can (?:i|you)|what is)\b/i.test(q)&&!a.length){
     const knowledge=[
      [/save|backup|restore|recover|offline/,"Use File → Save SheetMind workbook to download a native .sheetmind file, retaining formulas, formats, worksheets and charts. File → Open restores it. Local autosave may be browser-dependent, so save a separate file. No network, login or external AI service is required."],
      [/excel|xlsx|csv|import|export|open file/,"Use File → Open to import .xlsx, .csv, .tsv or .sheetmind files. Export Excel for basic workbook compatibility or Export CSV for values on the active sheet. Advanced Excel features, charts, macros, and unsupported functions may not round-trip; save the original workbook separately."],
      [/formula|function|calculation|recalculate/,"SheetMind supports manual formulas starting with = and natural-language calculation requests. Formulas recalculate when cell inputs change. The Formulas tab provides a function reference and AutoSum. For example, select A1:A10 and ask “Sum A1:A10 in A11”."],
      [/chart|graph|plot/,"Select a table with headers in the first row and categories in the first column. Choose Insert → Bar, Line or Pie chart, or ask “Create a bar chart from A1:C7”. Charts remain in native SheetMind files."],
      [/worksheet|sheet|tab|workbook/,"Click + beside the worksheet tabs to add a sheet; double-click a tab or use Sheet options to rename it. File → New workbook creates a blank workbook. Save separate .sheetmind files to keep multiple workbooks."],
      [/format|currency|color|conditional|percentage/,"Select cells and use Home to apply bold, italic, underline, alignment, fill, text colour or number formatting. Ask “Format B2:B7 as currency” or “Highlight negative values in E2:E7”."],
      [/sort|filter|data/,"Select a values-only table and use Data → Sort ascending or descending. Specify a sort column and say “with header” to preserve the first row. Formula-aware sorting, filters and pivot tables are planned, not available in this preview."],
      [/undo|edit|keyboard|shortcut|select/,"Click a cell, drag or Shift-click to select a range, then type to enter data. F2 edits a cell. Enter/Tab moves. Ctrl/Cmd+Z undoes, Ctrl/Cmd+Y redoes, and Ctrl/Cmd+S downloads the workbook."]
     ];
     for(let [pattern,answer] of knowledge)if(pattern.test(z))return {info:answer};
     return {info:help};
   }
   if(/\b(?:create|add|new)\b.*\b(?:worksheet|sheet|tab)\b/.test(z)){let m=q.match(/(?:named|called)\s+["']?(.+?)["']?\s*$/i);let name=(m?m[1]:"Sheet "+(wb.sheets.length+1)).slice(0,31);if(wb.sheets.some(x=>x.name.toLowerCase()===name.toLowerCase()))return error("A sheet with that name already exists.");return output("Create worksheet",name,[{type:"sheet",name}])}
   if(/\b(?:chart|graph|plot)\b/.test(z)){let rg=a.find(x=>x.includes(":"))||selection;if(!rg.includes(":"))return error("Select a table or provide a range with category labels and numeric values, e.g. A1:C7.");let type=/\bpie\b/.test(z)?"pie":/\bline\b/.test(z)?"line":"bar";return output("Create "+type+" chart",rg+" · First row is headers; first column is categories.",[{type:"chart",chart:{type,range:rg,title:"Chart · "+rg}}])}
   if(/\b(?:sort|order)\b/.test(z)){let rg=a.find(x=>x.includes(":"))||selection;let m=q.match(/\bby\s+(?:column\s+)?([A-Z]{1,3})(?:\d+)?\b/i);let box=SM.range(rg),c=m?SM.colNo(m[1]):box.c1;if(c<box.c1||c>box.c2)return error("Sort column must be inside the range.");return output("Sort rows",rg+" by column "+SM.col(c)+" · "+(/descend|largest|highest|z to a/.test(z)?"descending":"ascending")+". Formula-containing ranges cannot be sorted in this edition.",[{type:"sort",range:rg,column:c,desc:/descend|largest|highest|z to a/.test(z),header:/header/.test(z)}])}
   if(/\b(?:remove|clear|delete)\b.*\b(?:contents|values|cells|data)\b/.test(z)){let rg=a[0]||selection;return output("Clear cells",rg+" · removes cell contents, retaining formatting.",[{type:"clear",range:rg}])}
   if(/\b(?:highlight|format|make|colour|color|bold|italic|underline|align)\b/.test(z)&&!/(interest|calculate|compute|margin|profit|total|average)/.test(z)){let rg=a[0]||selection,style={};if(/negative|below zero/.test(z))style.negative=true;else if(/\b(?:bold)\b/.test(z))style.bold=true; if(/italic/.test(z))style.italic=true;if(/underline/.test(z))style.underline=true;if(/currency|rupee|\binr\b/.test(z))style.format="currency";else if(/percentage|percent/.test(z))style.format="percent";else if(/decimal|number/.test(z))style.format="number";else if(/date/.test(z))style.format="date";if(/center|centre/.test(z))style.align="center";if(/align.*left/.test(z))style.align="left";if(/align.*right/.test(z))style.align="right";if(/highlight|fill|background/.test(z)&&!style.negative)style.fill=/red/.test(z)?"#fce5e5":/blue/.test(z)?"#e1efff":/green/.test(z)?"#dff4e8":"#fff2c6";if(!Object.keys(style).length)return error("Specify a format such as bold, currency, percentage, center, or yellow highlight.");return output("Format "+rg,"Apply "+Object.keys(style).join(", ")+" to selected cells.",[{type:"style",range:rg,style}])}
   if(/\b(?:interest rate|rate of interest)\b/.test(z)&&/\b(?:calculate|compute|find|work out)\b/.test(z)){
     const p=sources[0],i=sources[1],y=sources[2];if(!p||!i||!y||![p,i,y].every(single))return error("Specify principal, total interest and years in that order, then the output cell. Example: Calculate interest rate using B2, B5 and B4 in B7.");
     if(/compound/.test(z))return write("=(1+"+i+"/"+p+")^(1/"+y+")-1",t||a[3],"percent");
     return write("="+i+"/("+p+"*"+y+")",t||a[3],"percent");
   }
   if(/\b(?:emi|monthly loan payment)\b/.test(z)){
     const [p,r,y]=sources;if(!p||!r||!y||![p,r,y].every(single))return error("Provide loan principal, annual rate in percentage points and years, then the output cell.");
     return write("=-PMT("+r+"/1200,"+y+"*12,"+p+")",t||a[3],"currency");
   }
   if(/\b(?:simple|compound)\s+interest\b/.test(z)){
     const p=sources[0],r=sources[1],y=sources[2];if(!p||!r||!y||![p,r,y].every(single))return error("Provide principal, annual interest rate and years in that order; for example “Calculate simple interest using B2, B3 and B4 in B5”. The rate is interpreted as a whole percent (8 means 8%).");
     return write(/compound/.test(z)?'='+p+'*((1+'+r+'/100)^'+y+'-1)':'='+p+'*'+r+'*'+y+'/100',t||a[3],"currency");
   }
   if(/\b(?:gst|tax|discount|markup)\b/.test(z)){let m=q.match(/(-?\d+(?:\.\d+)?)\s*%/);if(!m)return error("Specify the rate, for example “Calculate GST at 18% on C2:C7 in G2:G7”.");const rate=Number(m[1])/100,src=sources[0]||selection,dest=t||a[1];if(!dest)return error("Specify an output cell or range.");let factor=/including|inclusive|after|total with/.test(z)?(/discount/.test(z)?1-rate:1+rate):rate;return rowwise(src,dest,x=>"="+x+"*"+factor,"currency")}
   if(/\b(?:profit|difference|subtract|add|multiply|divide|margin|percentage change)\b/.test(z)&&sources.length>=2){
      let x=sources[0],y=sources[1],dest=t||a[2];if(!dest)return error("Specify the result cell or range.");let op=/divide|margin/.test(z)?"/":/multiply/.test(z)?"*":/subtract|difference|profit/.test(z)?"-":"+";
      if(/subtract/.test(z)&&/\bfrom\b/.test(z)){[x,y]=[y,x]}
      let yb=SM.range(y),xb=SM.range(x);if(yb.r2-yb.r1!==xb.r2-xb.r1&&y.includes(":"))return error("Both source ranges must have the same number of rows.");
      return rowwise(x,dest,(xx,i)=>"="+xx+op+SM.addr(yb.r1+(y.includes(":")?i:0),yb.c1),/margin/.test(z)?"percent":undefined)
   }
   let fm=q.match(/(?:formula\s+)?(=[\s\S]+?)\s+\b(?:in|into|at|to)\s+(?:cell\s+)?[A-Z]{1,3}[1-9]\d*\s*$/i);if(fm)return write(fm[1],t);
   let fn=/\b(?:average|mean)\b/.test(z)?"AVERAGE":/\bmedian\b/.test(z)?"MEDIAN":/\b(?:maximum|highest|max)\b/.test(z)?"MAX":/\b(?:minimum|lowest|min)\b/.test(z)?"MIN":/\bcount\b/.test(z)?"COUNT":/\b(?:sum|total|add up|add)\b/.test(z)?"SUM":null;
   if(fn){let dest=t||((a.length>1&&!a.at(-1).includes(":"))?a.at(-1):null);let srcs=t?sources:dest?sources.slice(0,-1):sources;let src=srcs.length?srcs.join(","):selection;return write("="+fn+"("+src+")",dest)}
   
   let entry=q.match(/\b(?:set|write|enter|put)\s+(?:cell\s+)?([A-Z]{1,3}[1-9]\d*)\s+(?:to|as|=)\s+(.+)$/i);if(entry)return output("Enter value",entry[1].toUpperCase()+" → "+entry[2],[{type:"write",values:{[entry[1].toUpperCase()]:entry[2]}}]);
   if(/\b(?:explain|show|what is|analyse|analyze|summary)\b/.test(z)&&a.length){let c=SM.calculator(wb),rg=a[0],vs=SM.cells(SM.range(rg)).map(x=>c.get(s,x)),num=vs.filter(x=>typeof x==="number"),sum=num.reduce((x,y)=>x+y,0);return {info:rg+" contains "+vs.filter(x=>x!=="").length+" populated cells. "+(num.length?"Numeric values: "+num.length+" · Sum: "+SM.display(sum)+" · Mean: "+SM.display(sum/num.length):"No numeric values found.")+(single(rg)&&s.cells[rg]?.startsWith("=")?" Formula: "+s.cells[rg]:"")}}
   return error("I couldn't map that request to a supported SheetMind action. "+help);
 }
 function apply(w,s,p){
   for(let op of p.ops){
     if(op.type==="write"){Object.entries(op.values).forEach(([a,v])=>SM.set(s,a,v))}
     else if(op.type==="style")SM.cells(SM.range(op.range)).forEach(a=>s.styles[a]={...s.styles[a],...op.style});
     else if(op.type==="clear")SM.cells(SM.range(op.range)).forEach(a=>delete s.cells[a]);
     else if(op.type==="sheet"){const n=SM.sheet(op.name);w.sheets.push(n);w.active=n.id;}
     else if(op.type==="chart"){s.charts.push(op.chart)}
     else if(op.type==="sort"){
       const b=SM.range(op.range),start=b.r1+(op.header?1:0),rows=[];let c=SM.calculator(w);
       for(let r=start;r<=b.r2;r++){let values=[],styles=[];for(let k=b.c1;k<=b.c2;k++){let a=SM.addr(r,k),v=s.cells[a]??"";if(v.startsWith("="))throw Error("Sorting formulas is not yet supported. Sort a values-only range.");values.push(v);styles.push(s.styles[a]??null)}rows.push({values,styles,key:c.get(s,SM.addr(r,op.column))})}
       rows.sort((a,b)=>{let x=a.key,y=b.key;if(x===""&&y!=="")return 1;if(y===""&&x!=="")return -1;let v=typeof x==="number"&&typeof y==="number"?x-y:String(x).localeCompare(String(y),undefined,{numeric:true});return op.desc?-v:v});
       rows.forEach((row,i)=>row.values.forEach((v,j)=>{let a=SM.addr(start+i,b.c1+j);SM.set(s,a,v);if(row.styles[j])s.styles[a]=row.styles[j];else delete s.styles[a]}))
     }
   }
 }
 return {plan,apply,help};
})();
if(typeof module!=="undefined")module.exports=Mind;
