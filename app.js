// SPDX-License-Identifier: GPL-2.0-only
"use strict";
const $=id=>document.getElementById(id);
const {colors,history:points}=window.snapshots;
const keys=Object.keys(colors);
const palette=Object.values(colors).map(s=>s.slice(1).match(/../g).map(v=>parseInt(v,16)));
const canvas=document.querySelector("canvas"),ctx=canvas.getContext("2d");
const filters=["status","module","subsystem"];
let snap,rows,map,visible,page,zoom=1,timer;
const fmt=n=>n==null?"—":n.toLocaleString("en-US");
const rate=(n,t)=>t?(100*n/t).toFixed(2)+"%":"—";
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
function show(i){
  snap=points[i];rows=snap.rows;
  $("time").value=i;put("date",snap.date);put("stamp",snap.date+" · "+snap.stage);
  put("summary",rows.length?"Coverage of inventoried functions only.":"Initial audit · The original PC executable has not been verified. A dash means no measurement is available.");
  for(const id of ["numbers","legend","trend","groups","dependencies","remaining","detail"])put(id,"");
  for(const [key,label] of [["MATCH","Byte-exact"],["PROVEN_EQUIVALENT","Proven equivalent"],["TESTED_EQUIVALENT","Tested equivalent"],["COMPILABLE","Compilable source"]]){
    const box=tag("div",label);box.append(tag("b",rate(snap.counts[key],rows.length)),tag("small",fmt(snap.counts[key])+" / "+fmt(snap.total.functions)+" functions"));$("numbers").append(box);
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
  for(const [a,b] of snap.edges)line("dependencies",a,"→ "+b);
  for(const s of points.slice(0,i+1)){
    if(s.series!==snap.series&&s.series!==null)continue;
    const l=line("trend",s.date+" · "+s.stage,s.total.functions?rate(s.counts.MATCH,s.total.functions)+" matched":"Audit · baseline pending");
    if(s.total.functions){
      const bar=tag("progress","");bar.max=s.total.functions;bar.value=s.counts.MATCH;l.append(bar);
      line("remaining",s.date,fmt(s.total.instructions-s.matched.instructions)+" instructions outside MATCH");
    }
  }
  if(!rows.length)put("remaining","The remaining volume depends on the first verified inventory.");
  map=rows.length?hilbertLayout(rows.map(r=>r.instructions),keys.length+1):null;
  canvas.hidden=!map;$("empty").hidden=!!map;
  for(const k of filters)options(k);
  for(const k of ["plus","minus","reset","query"])$(k).disabled=!map;
  reset();
}
function paint(){
  const q=$("query").value.trim().toLowerCase();visible=[];page=0;
  const indices=rows.map((r,i)=>{
    if(filters.every(k=>!$(k).value||$(k).value===r[k])&&[r.name,r.va||""].some(s=>s.toLowerCase().includes(q))){
      visible.push(i);return keys.indexOf(r.status);
    }
    return keys.length;
  });
  if(map){
    const image=ctx.createImageData(512,512);
    map.paint(indices,[...palette,[19,22,25]],image);ctx.putImageData(image,0,0);
  }
  list();
}
function describe(i){
  const r=rows[i];if(!r)return;
  put("detail",[r.va,r.name,r.module,r.subsystem,r.status,r.instructions+" instructions",r.bytes+" bytes"].filter(Boolean).join(" · "));
}
function select(i){
  describe(i);const [x,y]=map.center(i);const port=$("viewport");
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
function reset(){scale(1);$("query").value="";filters.forEach(k=>$(k).value="");put("detail","");paint()}
function inspect(e){
  const rect=canvas.getBoundingClientRect();
  describe(map.pick(Math.floor(512*(e.clientX-rect.left)/rect.width),Math.floor(512*(e.clientY-rect.top)/rect.height)));
}
canvas.onpointermove=canvas.onclick=inspect;
$("prev").onclick=()=>{page--;list()};$("next").onclick=()=>{page++;list()};
$("reset").onclick=reset;$("plus").onclick=()=>scale(zoom*2);$("minus").onclick=()=>scale(zoom/2);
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
