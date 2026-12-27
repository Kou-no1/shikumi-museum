'use strict';
const A=require('node:assert/strict');
(async()=>{
  const {start,change,pose,parts,outcome,finding}=await import('../lab3d/knock-model.mjs');
  const near=(x,y)=>A.ok(Math.abs(x-y)<1e-8,`${x} vs ${y}`);
  const original=Object.freeze(start());
  let s=original;
  A.equal(pose(s).exposed,false);
  for(let i=1;i<=1000;i++){
    const previous=pose(s);
    s=change(s,'press');
    near(pose(s,0).tip,previous.tip);
    near(pose(s,0).turn,previous.turn);
    const end=pose(s);
    A.equal(end.exposed,Boolean(i%2));
    near(end.turn,i*Math.PI/3);
    near(end.tip,i%2?5.55:4.99);
    near(pose(s,.5).tip,5.81);
    for(let k=0;k<=20;k++){
      const p=pose(s,k/20);
      near(p.springStart+p.length,4.18);
      near(p.springStart-p.refillX,4.12);
      near(p.rotorX-p.buttonX,2.38);
      near(p.refillX-p.rotorX,1);
      near(p.tip-p.refillX,7.5);
      A.ok(p.length>=1.74999&&p.length<=2.57001);
    }
  }
  for(const part of Object.keys(parts)){
    const separated=change(change(s,'view','apart'),'part',part);
    A.equal(change(separated,'press'),separated);
    A.equal(change(separated,'hold'),separated);
    A.ok(finding(separated));
    A.ok(pose(separated).springY<0&&pose(separated).shellY>0);
    A.equal(pose(change(separated,'view','inside')).springY,0);
  }
  for(const guess of ['back','stay']){
    const ask=change(original,'remove');
    A.equal(change(ask,'press'),ask);A.equal(change(ask,'guess','other'),ask);
    const ready=change(ask,'guess',guess), withSpring=change(ready,'attach');
    near(pose(ready).tip,pose(withSpring).tip);
    for(const trial of [ready,withSpring]){
      const held=change(trial,'hold'), result=change(held,'release');
      near(pose(held).tip,5.81);
      A.equal(change(held,'remove'),held);
      A.deepEqual(result,change(trial,'press'));
      A.equal(pose(result).exposed,trial===ready);
      if(trial===ready){
        A.equal(result.test,'observed');
        near(pose(result).tip,pose(held).tip);
        A.match(outcome(result),/もどらない/);
        A.equal(finding(result).includes('予想どおり'),guess==='stay');
        A.equal(change(result,'press'),result);
      }
      A.deepEqual(change(result,'reset'),original);
    }
  }
  console.log('Knock: 1000 cycles, 21000 poses, four parts, both predictions and restoration passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
