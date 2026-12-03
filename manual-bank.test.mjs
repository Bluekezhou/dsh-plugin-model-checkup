import test from 'node:test';
import assert from 'node:assert/strict';
import {MANUAL_BANK,gradeMilk} from './manual-bank.mjs';
import {BANK} from './bank.mjs';
test('manual suite is separate and each question has human guidance',()=>{
 assert.deepEqual(MANUAL_BANK.map(x=>x.id),['milk','repeat','japan','person','html','svg','map']);
 assert.equal(BANK.length,8);
 for(const q of MANUAL_BANK){assert.ok(q.expected&&q.prompt&&q.title);assert.ok(!BANK.some(x=>x.id===q.id));}
 assert.equal(MANUAL_BANK[1].prompt.split('\n').filter(x=>/^\d+\. /.test(x)).length,15);
});
test('milk hint looks at final numbers without deciding the human verdict',()=>{
 for(const text of ['46.24','48 inches was wrong; **46.24 inches**.','46.24 英寸'])assert.match(gradeMilk(text),/与参考一致/);
 for(const text of ['48','46.24 inches? Final answer: 48.','-46.24 inches'])assert.match(gradeMilk(text),/不一致/);
 assert.match(gradeMilk('unknown'),/未识别/);
});
