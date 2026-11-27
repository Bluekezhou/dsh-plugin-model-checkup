import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK,grade} from './bank.mjs';
const wrong=['33.90元','乙,甲,丙','4,8','答案：甲乙丙','{"蓝":3,"红":1}','{"name":"林涛","id":7,"phone":null}','[[1,2,4],[1,2,3]]','4'];
for(const [i,q] of BANK.entries()) test(q.id,()=>{
  assert.equal(grade(q.id,q.expected).pass,true);
  assert.equal(grade(q.id,wrong[i]).pass,false);
  assert.equal(grade(q.id,'').pass,false);
});
test('JSON order ignored, extra text and properties rejected',()=>{
  assert.equal(grade('order',' { "红":1, "蓝":5 } ').pass,true);
  for(const s of ['{"红":1,"蓝":5,"黑":0}','```json\n{"蓝":5,"红":1}\n```']) assert.equal(grade('order',s).pass,false);
});
test('line breaks and amount rounding',()=>{
 assert.equal(grade('lines','甲\r\n乙\r\n丙').pass,true);
 assert.equal(grade('money',((1235*3*85/100+240)/100).toFixed(2)+'元').pass,true);
});
