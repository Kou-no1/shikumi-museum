import assert from 'node:assert/strict';
import {frame,advance,limit} from '../lab3d/pair-model.mjs';
assert.equal(limit,4);
for(let i=0;i<=16;i++){
  const f=frame(i);
  assert.equal(f.leadX,480+26*Math.ceil(i/4));
  assert.equal(f.open,[2,3].includes(i%4));
  if(i%4===0)assert.equal(f.ballX>480,i%8===4);
  if(i<16){
    assert.equal(advance(i,true),i+1);
    assert.equal(advance(i,false),4*(1+Math.floor(i/4)));
  }
}
assert.equal(advance(16,false),0);
console.log('17 frames and both controls passed');
