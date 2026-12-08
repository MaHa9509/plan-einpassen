"use strict";
/* Tests für lib/mathe.js (Rechenteil der Georeferenzierung). Aufruf: node --test tests/ */
const test=require("node:test"), assert=require("node:assert/strict");
const {solve,lsq,homography,applyH,isConvex,normalizer}=require("../lib/mathe.js");
const nah=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,`${a} ≠ ${b}`);

test("solve löst ein 3×3-Gleichungssystem", ()=>{
  const x=solve([[2,1,-1],[-3,-1,2],[-2,1,2]],[8,-11,-3]);
  [2,3,-1].forEach((w,i)=>nah(x[i],w));
});

test("solve meldet singuläre Matrix", ()=>{
  assert.throws(()=>solve([[1,2],[2,4]],[1,2]),/singular/);
});

test("lsq trifft eine Gerade durch verrauschte Punkte", ()=>{
  const xs=[0,1,2,3,4], ys=[1.1,2.9,5.1,6.9,9.0];           // etwa y = 2x + 1
  const [m,c]=lsq(xs.map(x=>[x,1]),ys);
  nah(m,1.98,1e-9); nah(c,1.04,1e-9);
});

test("homography bildet 4 Punkte exakt ab und bleibt für Zwischenpunkte stimmig", ()=>{
  const s=[[0,0],[100,0],[100,50],[0,50]], d=[[10,20],[210,30],[200,140],[5,120]];
  const H=homography(s,d);
  s.forEach((p,i)=>{ const q=applyH(H,...p); nah(q[0],d[i][0]); nah(q[1],d[i][1]); });
  const t=homography(d,s), m=applyH(H,50,25), z=applyH(t,...m);   // hin und zurück
  nah(z[0],50); nah(z[1],25);
});

test("homography mit mehr als 4 Punkten (Ausgleich) gibt reine Verschiebung zurück", ()=>{
  const s=[[0,0],[10,0],[10,10],[0,10],[5,5]], d=s.map(([x,y])=>[x+3,y-2]);
  const H=homography(s,d), q=applyH(H,7,4);
  nah(q[0],10); nah(q[1],2);
});

test("isConvex erkennt konvexe und überschlagene Vierecke", ()=>{
  assert.equal(isConvex([[0,0],[1,0],[1,1],[0,1]]),true);
  assert.equal(isConvex([[0,0],[1,1],[1,0],[0,1]]),false);
  assert.equal(isConvex([[0,0],[1,0],[2,0],[0,1]]),false);   // drei Punkte auf einer Linie
});

test("normalizer zentriert, skaliert und lässt sich umkehren", ()=>{
  const pts=[[10,10],[20,10],[20,30],[10,30]], n=normalizer(pts);
  const z=pts.map(n.f), m=z.reduce((a,p)=>[a[0]+p[0]/4,a[1]+p[1]/4],[0,0]);
  nah(m[0],0); nah(m[1],0);
  const r=n.inv(n.f([13,27])); nah(r[0],13); nah(r[1],27);
});
