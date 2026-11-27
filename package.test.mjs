import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const get = name => readFile(new URL(name,import.meta.url),'utf8');
test('package entries resolve, bundle target and client factory agree',async()=>{
  const pkg=JSON.parse(await get('package.json'));
  const host=await import(pkg.exports['.']);
  assert.equal(typeof host.apply,'function');
  const client=await get(pkg.exports['./client']);
  assert.ok(client.includes('__ModuleLoader__'));
  assert.ok(client.includes(pkg.name));
  assert.ok((await get(pkg.dsh.bundle.patch)).includes('name: '+pkg.name));
  for(const lang of ['en','zh']){
    const meta=JSON.parse(await get(pkg.exports['./locale/*.json'].replace('*',lang))).meta;
    assert.equal(meta.title,lang==='zh'?'模型体检':'Model checkup');assert.ok(meta.description);
  }
  assert.ok((await get(pkg.exports['./icon'])).includes('viewBox="0 0 36 36"'));
});
