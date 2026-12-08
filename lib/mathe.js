"use strict";
/* Rechenteil ohne Karte: Gleichungssysteme, Homographie, Konvexität, Normierung. Tests: tests/mathe.test.js */
function solve(A,b){
  const n=b.length, M=A.map((r,i)=>[...r,b[i]]);
  for(let c=0;c<n;c++){
    let p=c; for(let r=c+1;r<n;r++) if(Math.abs(M[r][c])>Math.abs(M[p][c])) p=r;
    [M[c],M[p]]=[M[p],M[c]];
    if(Math.abs(M[c][c])<1e-12) throw new Error("singular");
    for(let r=0;r<n;r++){ if(r===c) continue; const f=M[r][c]/M[c][c]; for(let k=c;k<=n;k++) M[r][k]-=f*M[c][k]; }
  }
  return M.map((r,i)=>r[n]/r[i]);
}
function lsq(A,b){ // kleinste Quadrate über Normalgleichungen
  const k=A[0].length, N=Array.from({length:k},()=>new Array(k).fill(0)), v=new Array(k).fill(0);
  A.forEach((r,i)=>{ for(let p=0;p<k;p++){ v[p]+=r[p]*b[i]; for(let q=0;q<k;q++) N[p][q]+=r[p]*r[q]; } });
  return solve(N,v);
}
function homography(s,d){
  const A=[],b=[];
  for(let i=0;i<s.length;i++){ const [x,y]=s[i],[u,v]=d[i];
    A.push([x,y,1,0,0,0,-x*u,-y*u]); b.push(u);
    A.push([0,0,0,x,y,1,-x*v,-y*v]); b.push(v); }
  return [...(s.length===4?solve(A,b):lsq(A,b)),1];
}
function applyH(H,x,y){ const w=H[6]*x+H[7]*y+H[8]; return [(H[0]*x+H[1]*y+H[2])/w,(H[3]*x+H[4]*y+H[5])/w]; }
function isConvex(p){
  let sign=0;
  for(let i=0;i<4;i++){ const a=p[i],b=p[(i+1)%4],c=p[(i+2)%4];
    const cr=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);
    if(Math.abs(cr)<1e-9) return false;
    const s=Math.sign(cr); if(sign===0) sign=s; else if(s!==sign) return false; }
  return true;
}
function normalizer(pts){
  const n=pts.length, m=[0,0]; pts.forEach(p=>{m[0]+=p[0]/n;m[1]+=p[1]/n;});
  let s=0; pts.forEach(p=>{s+=((p[0]-m[0])**2+(p[1]-m[1])**2)/n;}); s=Math.sqrt(s/2)||1;
  return {f:p=>[(p[0]-m[0])/s,(p[1]-m[1])/s], inv:p=>[p[0]*s+m[0],p[1]*s+m[1]]};
}
if(typeof module!=="undefined") module.exports={solve,lsq,homography,applyH,isConvex,normalizer};   // für die Tests (node --test)
