import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {prepare} from './start.mjs'

const run=(...args)=>spawnSync(process.execPath,[fileURLToPath(new URL('start.mjs',import.meta.url)),...args],{encoding:'utf8'})
test('default remains balanced',()=>{
  assert.equal(prepare('2','Фильтр'),prepare('2','Фильтр',{profile:'balanced'}))
})
test('lite alias',()=>{
  assert.equal(run('--lite','2','Фильтр').stdout,run('--profile','economy','2','Фильтр').stdout)
})
test('economy preserves high risk checks',()=>{
  for(const task of ['Оплата','Удалить базу данных']){
    assert.match(prepare('2',task,{profile:'economy'}),/полный режим/)
  }
})
test('max checks code exactly once',()=>{
  for(const task of ['Фильтр','Оплата']){
    assert.equal(prepare('2',task,{profile:'max'}).match(/\$code-reviewing/g).length,1)
  }
})
test('max layout checks',()=>{
  assert.match(prepare('3','Шрифт',{profile:'max'}),/\$layout-reviewing/)
})
test('all profiles preserve read-only and planning constraints',()=>{
  for(const profile of ['economy','balanced','max']){
    assert.match(prepare('1','Поиск',{profile}),/Код пока не меняй/)
    assert.match(prepare('4','Поиск',{profile}),/Файлы не меняй/)
  }
})
test('invalid and conflicting profiles fail before prompting',()=>{
  for(const args of [['--profile'],['--profile','other'],['--lite','--profile','max'],['--profile','max','--profile','balanced']]){
    assert.equal(run(...args).status,1)
  }
})
test('help is available offline',()=>{
  assert.match(run('--help').stdout,/economy\|balanced\|max/)
})
