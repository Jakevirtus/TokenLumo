import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {latest,save,summary} from './memory.mjs'

const data={version:'0.9.0',task:'Фильтр',decision:'Локальный поиск',next:'Проверь фильтр'}
function project(t){
  const root=mkdtempSync(join(tmpdir(),'lite-test-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  return root
}
const run=(root,script,...args)=>execFileSync(process.execPath,[fileURLToPath(new URL(script+'.mjs',import.meta.url)),...args],{cwd:root,encoding:'utf8'})
test('project isolation',t=>{
  const root=project(t)
  save(root,0,data)
  assert.equal(latest(project(t)),null)
  assert.match(summary(latest(root)),/Фильтр/)
})
test('concurrent stale update cannot overwrite a decision',t=>{
  const root=project(t)
  save(root,0,data)
  assert.throws(()=>save(root,0,{...data,decision:'Другое'}),/изменилась/)
  assert.equal(latest(root).decision,data.decision)
})
test('numeric versions and same-version checkpoints',t=>{
  const root=project(t)
  save(root,0,data)
  save(root,1,data)
  save(root,2,{...data,version:'0.10.0'})
  assert.throws(()=>save(root,3,data),/ниже/)
  assert.equal(latest(root).rev,3)
})
test('invalid input leaves no records',t=>{
  const root=project(t)
  for(const patch of [{task:''},{next:'a\nb'},{decision:'a'.repeat(501)},{version:'1.x'}])
    assert.throws(()=>save(root,0,{...data,...patch}))
  assert.equal(latest(root),null)
})
test('corrupt latest record blocks writes',t=>{
  const root=project(t)
  save(root,0,data)
  writeFileSync(join(root,'.ai-dev-memory','1.json'),'{')
  assert.throws(()=>save(root,1,data))
})
test('history retains earlier decisions',t=>{
  const root=project(t)
  run(root,'memory','save','0',...Object.values(data))
  save(root,1,{...data,decision:'Поиск по индексу'})
  assert.match(run(root,'memory','history'),/Локальный поиск[\s\S]*Поиск по индексу/)
  assert.doesNotMatch(run(root,'memory','show'),/Локальный поиск/)
})
test('context is opt-in and short prompt count includes notes',t=>{
  const root=project(t)
  save(root,0,data)
  assert.doesNotMatch(run(root,'start','4','Тест'),/Локальный поиск/)
  const text=run(root,'start','--resume','--lite','4').replaceAll('\r\n','\n').trimEnd()
  assert.match(text,/Задача: Проверь фильтр/)
  assert.match(text,/Локальный поиск/)
  assert.equal(Number(text.match(/символов: (\d+)/)[1]),Array.from(text.split('\n\n').slice(1).join('\n\n')).length)
})
test('resume preserves risk routing and read-only review',t=>{
  const root=project(t)
  save(root,0,{...data,next:'Проверь оплату'})
  const result=run(root,'start','--lite','--resume','4')
  assert.match(result,/полный режим/)
  assert.match(result,/Файлы не меняй/)
})
import {mkdirSync} from 'node:fs'
test('a busy writer blocks publication without changing history',t=>{
  const root=project(t)
  save(root,0,data)
  mkdirSync(join(root,'.ai-dev-memory','writing.lock'))
  assert.throws(()=>save(root,1,data),/Параллельная/)
  assert.equal(latest(root).rev,1)
})
