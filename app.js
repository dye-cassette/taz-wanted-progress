// SPDX-License-Identifier: GPL-2.0-only
"use strict";
const $=id=>document.getElementById(id);
const {colors,history:surveys,reviews=[]}=window.snapshots;
const points=surveys.flatMap(s=>[s,...reviews.filter(r=>r.series===s.series)]);
const keys=Object.keys(colors);
const palette=Object.values(colors).map(s=>s.slice(1).match(/../g).map(v=>parseInt(v,16)));
const canvas=document.querySelector("canvas"),ctx=canvas.getContext("2d");
const filters=["status","module","subsystem"];
let snap,rows,map,visible,page,zoom=1,timer;
const fmt=n=>n==null?"—":n.toLocaleString("en-US");
const rate=(n,t)=>{
  if(!t)return "—";
  const percent=100*n/t;
  if(percent>0&&percent<0.0001)return "<0.0001%";
  return percent.toFixed(percent>0&&percent<0.01?4:2)+"%";
};
const put=(id,value)=>$(id).textContent=value;
function tag(type,value){const el=document.createElement(type);el.textContent=value;return el}
function line(id,left,right){
  const div=tag("div","");div.className="row";
  div.append(typeof left==="string"?tag("span",left):left,tag("span",right));$(id).append(div);return div;
}
function options(key){
  const f=$(key);f.replaceChildren(new Option("All",""));
  for(const v of new Set(rows.map(r=>r[key])))f.add(new Option(v,v));
  f.disabled=!rows.length;
}
function titleOf(s){
  return s.date+" · "+s.stage+(s.preliminary?" / survey "+s.series:s.batch?" / "+s.batch:"");
}
function show(i){
  snap=points[i];rows=snap.rows;
  $("time").value=i;put("date",titleOf(snap));put("stamp",titleOf(snap));
  put("summary",rows.length?"Coverage of inventoried functions only.":"Initial audit · The original PC executable has not been verified. A dash means no measurement is available.");
  const info=snap.inspection;
  $("inspection").hidden=!info;
  put("inspection","");
  put("verification",info?"Two independent reads agree on both module hashes. No second retail copy was available.":"Tool checks only. No game comparison available.");
  if(info){
    put("summary",snap.preliminary?"Preliminary inventory · Each survey has its own denominator. Percentages cover only the selected candidates.":"Owner-supplied PC disc inspected · Independent retail comparison unavailable.");
    $("inspection").append(tag("b","Windows x86 · PE32 · Direct3D 8"),
      tag("small",info.sections+" sections · "+info.imports+" imports from "+info.libraries+" libraries · "+info.packages+" package entries"));
  }
  put("scope",snap.preliminary?fmt(rows.length)+" candidates · "+fmt(snap.total.instructions)+" instructions · "+fmt(snap.total.bytes)+" bytes. Boundaries are preliminary. Uniform color means every candidate is unclassified.":"");
  $("review").hidden=!snap.checks;
  put("buildState","Game compilation, linking and runtime are unverified.");
  if(snap.checks){
    const c=snap.checks, compiled=rows.filter(r=>r.compiled);
    put("summary","Source recovery · Survey "+snap.series+" provides the denominator for this batch. The total number of game functions is unknown.");
    put("scope",fmt(rows.length)+" candidates · "+fmt(snap.total.instructions)+" instructions · "+fmt(snap.total.bytes)+" bytes. Gray areas still await classification.");
    put("recovered",fmt(compiled.length)+" compiled functions · "+fmt(compiled.reduce((s,r)=>s+r.instructions,0))+" original instructions · "+fmt(compiled.reduce((s,r)=>s+r.bytes,0))+" original bytes");
    put("outcome",snap.batch+" · "+fmt(c.cases)+" differential comparisons across "+fmt(c.functions)+" functions · "+fmt(c.differences)+" differences in the same emulator."+
      (c.platform?" A separate hardware comparison found "+fmt(c.platform)+" differences in NaN handling.":""));
    if(snap.batch==="B19"){
      put("outcome",snap.batch+" · "+fmt(c.cases)+" comparisons passed with simulated system calls. Both return rules were also checked across the full 32-bit range. The input object must be separate from the temporary stack. Resource ownership and waiting time are outside this check.");
    }
    if(snap.batch==="B18"){
      put("outcome",snap.batch+" · "+fmt(c.cases)+" distinct clock sequences passed at three precision settings. Tests cover initialization, state changes and diagnostic arguments. They stop at the logging boundary. Missing samples and stalled counters are outside the total.");
    }
    if(snap.batch==="B17"){
      put("outcome",snap.batch+" · "+fmt(c.cases)+" distinct inputs passed at three precision settings. Tests compare the register result and the value saved by callers, including a lookup when the supplied height is zero. They exclude exception flags and unused argument copies.");
    }
    if(snap.batch==="B16"){
      put("outcome",snap.batch+" · "+fmt(c.cases)+" distinct output layouts passed. All 16 combinations of requested outputs preserve the order of reads and writes, including shared destinations. The check covers valid memory in a single thread and excludes unused return registers.");
    }
    if(snap.batch==="B15"){
      put("outcome",snap.batch+" · "+fmt(c.cases)+" unique input pairs passed at three precision settings. Each pair counts once. The comparison covers values, caller-visible branches and argument storage. It excludes unmasked exceptions and other status flags.");
    }
    if(snap.batch==="B14"){
      put("outcome",snap.batch+" · "+fmt(c.cases)+" comparisons confirmed the argument and stack behavior of one system call. Two short waits were also run separately. The result makes no guarantee about elapsed time.");
    }
    if(snap.batch==="B13"){
      put("outcome",snap.batch+" · "+fmt(c.cases)+" comparisons passed with identical clock samples. If a clock returns without writing a sample, the rebuilt routine returns zero. The original can return previous buffer contents. Results differed in 63 of 64 such trials, excluded from the total.");
    }
    if(snap.batch==="B11"){
      put("outcome",snap.batch+" · "+fmt(c.cases)+" comparisons passed under exclusive access. A read of the unchanged index is omitted on successful removal. A function with two relocated addresses remains outside the byte-exact count.");
    }
    if(snap.batch==="B10"){
      put("outcome",snap.batch+" · "+fmt(c.cases)+" comparisons of return values and writes passed. The first byte-exact function covers 4 instructions and 11 bytes. One list operation skipped repeated reads in 678 of 756 cases. Its tests assume exclusive access.");
    }
    if(snap.batch==="B07"){
      put("outcome",$("outcome").textContent+" A test callback changed the list during traversal. Game callbacks remain unverified.");
    }
    if(["B05","B06"].includes(snap.batch)){
      const previous=surveys.find(s=>s.series===snap.series-1);
      const added=snap.total.functions-previous.total.functions;
      put("summary","Survey "+snap.series+" added "+fmt(added)+" candidates. The "+fmt(compiled.length)+" previously reviewed functions kept their status. The total number of game functions remains unknown.");
      put("outcome","Rechecked "+fmt(c.cases)+" comparisons across four earlier groups. No differences in the same emulator. A separate hardware comparison found "+fmt(c.platform)+" differences in NaN handling.");
    }
    put("buildState","An isolated x86 test program was linked. Full game linking and runtime remain unverified.");
    put("verification","Each function has one status. Tested equivalent excludes byte-exact matches. Experimental coverage is limited to the tested inputs and floating-point settings.");
  }
  $("empty").firstElementChild.textContent=info?"Awaiting a function inventory":"Awaiting a verified executable";
  for(const id of ["numbers","legend","trend","groups","dependencies","remaining","detail"])put(id,"");
  for(const [key,label] of [["MATCH","Byte-exact"],["PROVEN_EQUIVALENT","Proven equivalent"],["TESTED_EQUIVALENT","Tested equivalent"],["COMPILABLE","Compilable source"]]){
    const box=tag("div",label);box.append(tag("b",rate(snap.counts[key],rows.length)),tag("small",fmt(snap.counts[key])+" / "+fmt(snap.total.functions)+(snap.preliminary||snap.checks?" candidates":" functions")));$("numbers").append(box);
  }
  for(const k of keys){
    const part=rows.filter(r=>r.status===k);
    if(keys.indexOf(k)>4&&!part.length)continue;
    const sw=tag("i","");sw.style.backgroundColor=colors[k];
    const label=tag("span",k.replaceAll("_"," "));label.prepend(sw);
    line("legend",label,fmt(rows.length?part.length:null)+" · "+rate(part.reduce((n,r)=>n+r.instructions,0),snap.total.instructions));
  }
  for(const k of ["instructions","bytes"])line("legend","Matched "+k,fmt(snap.matched[k])+" / "+fmt(snap.total[k])+" · "+rate(snap.matched[k],snap.total[k]));
  for(const m of new Set(rows.map(r=>r.module))){
    const group=rows.filter(r=>r.module===m);
    line("groups",m,group.filter(r=>r.status==="MATCH").length+" / "+group.length+" matched");
  }
  if(!rows.length)put("groups","No modules have been verified.");
  if(!snap.edges.length)put("dependencies","No confirmed engine dependencies.");
  if(info){
    put("dependencies","Static import relationships · runtime not tested");
    for(const group of ["Graphics · Direct3D 8","Input · DirectInput 8","Audio · DirectSound","Video · Bink"])line("dependencies","PC executable →",group);
    const context=tag("p",info.paths+" source path references across "+info.groups+" engine folders. Module boundaries are unverified.");
    if(!rows.length)put("groups","");
    $("groups").prepend(context);
  }
  for(const [a,b] of snap.edges)line("dependencies",a,"→ "+b);
  for(const s of points.slice(0,i+1)){
    const l=line("trend",titleOf(s),s.total.functions?fmt(s.total.functions)+" candidates · "+fmt(s.total.instructions)+" instructions · "+rate(s.counts.MATCH,s.total.functions)+" matched":s.inspection?"PC media inspected":"Audit · baseline pending");
    if(s.series!==snap.series&&s.series!==null)continue;
    if(s.total.functions){
      const bar=tag("progress","");bar.max=s.total.functions;bar.value=s.counts.MATCH;l.append(bar);
      line("remaining",s.date,fmt(s.total.instructions-s.matched.instructions)+" instructions outside MATCH");
    }
  }
  if(snap.preliminary||snap.checks)put("remaining",fmt(snap.total.instructions-snap.matched.instructions)+" catalogued instructions outside MATCH. The full workload is unknown.");
  if(!rows.length)put("remaining","The remaining volume depends on the first verified inventory.");
  map=rows.length?hilbertLayout(rows.map(r=>r.instructions),keys.length+1):null;
  canvas.hidden=!map;$("empty").hidden=!!map;
  for(const k of filters)options(k);
  for(const k of ["plus","minus","reset","query"])$(k).disabled=!map;
  reset();
}
let compiledOnly=false;
function paint(){
  $("reviewed").textContent=compiledOnly?"Show all functions":"Explore compiled functions ↓";
  const q=$("query").value.trim().toLowerCase();visible=[];page=0;
  const indices=rows.map((r,i)=>{
    if((!compiledOnly||r.compiled)&&filters.every(k=>!$(k).value||$(k).value===r[k])&&[r.name,r.va||""].some(s=>s.toLowerCase().includes(q))){
      visible.push(i);return keys.indexOf(r.status);
    }
    return keys.length;
  });
  pinned=hover=-1;put('detail','');activeIndices=indices;
  draw();
  list();
}
let activeIndices;
function draw(){
  if(!map)return;
  const image=ctx.createImageData(512,512);
  map.paint(activeIndices,[...palette,[19,22,25]],image);frame=image;ctx.putImageData(image,0,0);
}
function describe(i){
  const r=rows[i];if(!r)return;
  put("detail",[r.va,r.name,r.module,r.subsystem,r.status,r.instructions+" instructions",r.bytes+" bytes"].filter(Boolean).join(" · "));
}
let frame,pinned=-1,hover=-1;
function highlight(i){
  if(!map || !frame)return;
  ctx.putImageData(frame,0,0);
  if(i<0)return;
  const [x,y]=map.center(i);
  ctx.fillStyle="#f4bd65";
  map.region(i,(cx,cy)=>ctx.fillRect(cx,cy,1,1));
  ctx.strokeStyle="#fff";ctx.strokeRect(x-3.5,y-3.5,7,7);
}
function select(i){
  pinned=i;highlight(i);describe(i);
  const [x,y]=map.center(i);const port=$("viewport");
  $("binary").scrollIntoView();port.scrollTo((x+.5)*canvas.clientWidth/512-port.clientWidth/2,(y+.5)*canvas.clientHeight/512-port.clientHeight/2);
}
function list(){
  put("registry",!rows.length?"No verified function inventory.":visible.length?"":"No results.");
  for(const i of visible.slice(page*20,page*20+20)){
    const r=rows[i],btn=tag("button",[r.va,r.name].filter(Boolean).join(" "));btn.onclick=()=>select(i);
    line("registry",btn,r.module+" · "+r.instructions+" instructions · "+r.status);
  }
  put("page",visible.length?(page+1)+" / "+Math.ceil(visible.length/20):"—");
  $("prev").disabled=!page;$("next").disabled=(page+1)*20>=visible.length;
}
function scale(z){zoom=Math.max(1,Math.min(16,z));canvas.style.width=zoom*100+"%"}
function reset(){compiledOnly=false;scale(1);$("query").value="";filters.forEach(k=>$(k).value="");put("detail","");paint()}
function inspect(e){
  const rect=canvas.getBoundingClientRect();
  const i=map.pick(Math.floor(512*(e.clientX-rect.left)/rect.width),Math.floor(512*(e.clientY-rect.top)/rect.height));
  if(i!==hover && i>=0){
    hover=i;highlight(i);describe(i);
  }
}
canvas.onpointermove=inspect;
canvas.onpointerleave=()=>{hover=-1;highlight(pinned);if(pinned>=0)describe(pinned);else put("detail","")};
canvas.onclick=e=>{
  const rect=canvas.getBoundingClientRect();
  const i=map.pick(Math.floor(512*(e.clientX-rect.left)/rect.width),Math.floor(512*(e.clientY-rect.top)/rect.height));
  if(i>=0)select(i);
};
$("prev").onclick=()=>{page--;list()};$("next").onclick=()=>{page++;list()};
$("reset").onclick=reset;$("plus").onclick=()=>scale(zoom*2);$("minus").onclick=()=>scale(zoom/2);
$("reviewed").onclick=()=>{
  const activate=!compiledOnly;
  reset();
  if(activate){compiledOnly=true;paint()}
  $("functions").scrollIntoView();
};
for(const key of [...filters,"query"])$(key).oninput=paint;
$("time").max=points.length-1;$("time").disabled=$("play").disabled=points.length<2;
function pause(){clearInterval(timer);timer=null;put("play","Play")}
$("time").oninput=e=>{pause();show(+e.target.value)};
$("play").onclick=()=>{
  if(timer)return pause();
  if(+ $("time").value===points.length-1)show(0);
  put("play","Pause");timer=setInterval(()=>{const i=+$("time").value+1;show(i);if(i===points.length-1)pause()},1000);
};
show(points.length-1);
