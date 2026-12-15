/*
 * SPDX-License-Identifier: GPL-2.0-only
 * Adapted from NoahBPeterson/spore-decomp, tools/site/addrmap.py (JS)
 * https://github.com/NoahBPeterson/spore-decomp/blob/3d87ee7f0abb7fcb876e10f1620fc2d20ad8637f/tools/site/addrmap.py
 * Modified 2026-12-15 for Game Engine Reconstruction & Modernization.
 * Isolated geometry, weighted paint and picking. Added variable state count,
 * coordinate lookup and hit ranges. See COPYING.map for license and warranty.
 */
function hilbertLayout(size,S) {
const N=size.length;
if (!N || size.some(n=>!Number.isSafeInteger(n)||n<=0)) throw Error('Invalid function weights');
const off=new Float64Array(N+1);for(let i=0;i<N;i++)off[i+1]=off[i]+size[i];const TOTAL=off[N];
const ORDER=9,SIDE=1<<ORDER,CELLS=SIDE*SIDE,PER=TOTAL/CELLS;
const cx=new Uint16Array(CELLS),cy=new Uint16Array(CELLS);
for(let d=0;d<CELLS;d++){let x=0,y=0,t=d;for(let s=1;s<SIDE;s*=2){const rx=1&(t>>1),ry=1&(t^rx);
 if(ry===0){if(rx===1){x=s-1-x;y=s-1-y}const q=x;x=y;y=q}x+=s*rx;y+=s*ry;t>>=2}cx[d]=x;cy[d]=y}
const inv=new Int32Array(CELLS);for(let d=0;d<CELLS;d++)inv[cy[d]*SIDE+cx[d]]=d;
const W=[];for(let q=0;q<S;q++)W.push(new Float32Array(CELLS));
function paint(s,C,img){for(const w of W)w.fill(0);
 for(let i=0;i<N;i++){const a=off[i]/PER,b=off[i+1]/PER,w=W[s[i]];let c=Math.floor(a);const e=Math.min(CELLS-1,Math.floor(b-1e-9));
  if(c===e){w[c]+=b-a;continue}w[c]+=c+1-a;for(c++;c<e;c++)w[c]+=1;w[e]+=b-e}
 const p=img.data;
 for(let d=0;d<CELLS;d++){let t=0;for(let q=0;q<S;q++)t+=W[q][d];t=t||1;const j=(cy[d]*SIDE+cx[d])*4;let r=0,g=0,b=0;
  for(let q=0;q<S;q++){const f=W[q][d]/t;r+=f*C[q][0];g+=f*C[q][1];b+=f*C[q][2]}p[j]=r;p[j+1]=g;p[j+2]=b;p[j+3]=255}

}
function pick(x,y) {
 if(x<0||y<0||x>=SIDE||y>=SIDE)return -1;
 const pos=(inv[y*SIDE+x]+.5)*PER;let lo=0,hi=N-1;
 while(lo<hi){const m=(lo+hi+1)>>1;if(off[m]<=pos)lo=m;else hi=m-1}

 return lo;
}
function center(i) {
 const d=Math.floor((off[i]+off[i+1])/(2*PER));
 return [cx[d],cy[d]];
}
function region(i,visit) {
 // Outline the cells whose midpoints belong to the chosen function.
 const first=Math.ceil(off[i]/PER-.5),last=Math.ceil(off[i+1]/PER-.5);
 for(let d=first;d<last;d++)visit(cx[d],cy[d]);
}
return {side:SIDE,paint,pick,center,region};
}
