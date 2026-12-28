import {test} from 'node:test'
import assert from 'node:assert/strict'
import {repair} from './repair.mjs'
test('clean check skips fixes',()=>{
  assert.deepEqual(repair(()=>0,()=>assert.fail()),{passed:true,attempts:0})
})
test('repeat the check after the last allowed fix',()=>{
  let calls=0
  assert.deepEqual(repair(()=>++calls===3?0:1,()=>0),{passed:true,attempts:2})
})
test('stop on exhausted budget',()=>{
  let calls=0
  assert.deepEqual(repair(()=>1,()=>{calls++;return 0},3),{passed:false,attempts:3})
  assert.equal(calls,3)
})
test('reject invalid limits before execution',()=>{
  for(const n of [0,4,1.5,NaN]) assert.throws(()=>repair(()=>0,()=>0,n),/1 до 3/)
})
test('operational errors stop the cycle',()=>{
  assert.throws(()=>repair(()=>2,()=>assert.fail()),/код 2/)
  assert.throws(()=>repair(()=>1,()=>1),/код 1/)
})

import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
test('CLI validates paths, fixes once, verifies and skips further writes',t=>{
  const cwd=mkdtempSync(join(tmpdir(),'lite repair-'))
  t.after(()=>rmSync(cwd,{recursive:true,force:true}))
  const cli=fileURLToPath(new URL('repair.mjs',import.meta.url))
  const run=(fix='fix.mjs')=>spawnSync(process.execPath,[cli,'check.mjs',fix],{cwd,encoding:'utf8'})
  writeFileSync(join(cwd,'check.mjs'),"import {existsSync} from 'node:fs';process.exitCode=existsSync('done')?0:1")
  writeFileSync(join(cwd,'fix.mjs'),"import {appendFileSync} from 'node:fs';appendFileSync('done','x')")
  assert.equal(run(cli).status,2)
  assert.equal(run().status,0)
  assert.match(run().stdout,/исправления: 0/)
  assert.equal(readFileSync(join(cwd,'done'),'utf8'),'x')
})
