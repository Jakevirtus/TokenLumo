import {test} from 'node:test'
import assert from 'node:assert/strict'
import {prepare} from './start.mjs'
for (const [key,skill] of Object.entries({1:'user-spec-planning',2:'test-master',3:'layout-writing',4:'code-reviewing'})) {
  test(skill,()=>{
    const result=prepare(key,'Моя задача')
    assert.ok(result.includes('$'+skill))
    assert.match(result,/Моя задача/)
    assert.match(result,/символах: [1-9]\d*/)
    if(key==='4') assert.match(result,/Файлы не меняй/)
  })
}
test('invalid input',()=>{
  assert.throws(()=>prepare('0','x'))
  assert.throws(()=>prepare('1','  '))
})

import {assess} from './complexity.mjs'
for (const [task,level] of [
  ['Исправь опечатку в заголовке','S'],
  ['Измени цвет кнопки','S'],
  ['Исправь опечатку и добавь фильтр','M'],
  ['Фильтр не работает','M'],
  ['Измени цвет кнопки оплаты','L'],
  ['ПЛАТЁЖ не проходит','L'],
  ['Исправь проверку доступа','L'],
  ['Удалить записи о платежах из таблицы','XL'],
  ['Миграция базы данных','XL']
]) test(task,()=>assert.equal(assess('2',task).level,level))

test('keep read-only and planning constraints',()=>{
  assert.match(prepare('4','Оплата'),/Файлы не меняй/)
  assert.match(prepare('1','Миграция'),/Код пока не меняй/)
  assert.match(prepare('2','Миграция'),/отката/)
})
test('skills adapt without leaking into later requests',()=>{
  assert.doesNotMatch(prepare('2','Исправь опечатку'),/\$test-master/)
  assert.match(prepare('2','Платёж'),/\$code-reviewing/)
  assert.doesNotMatch(prepare('2','Фильтр'),/\$code-reviewing/)
})

test('Windows startup settings vs ordinary desktop tasks',()=>{
  assert.equal(assess('2','Исправь автозапуск через реестр Windows').level,'L')
  assert.equal(assess('2','Исправь прогноз заряда мыши в Windows').level,'M')
  assert.equal(assess('2','Исправь опечатку в уведомлении Windows').level,'S')
})

import {inventory,lengthOf} from './context.mjs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
test('compact routes preserve the task without explicit skills',()=>{
  for(const key of ['2','3','4']){
    const result=prepare(key,'Проверка виджета',{lite:true})
    assert.match(result,/Проверка виджета/)
    assert.doesNotMatch(result,/SKILL\.md|\$[a-z]/)
    if(key==='4') assert.match(result,/Файлы не меняй/)
    if(key==='3') assert.match(result,/узком и широком/)
  }
})
test('risk and planning fall back to full prompts',()=>{
  for(const [key,task] of [['1','Фильтр'],['2','Ошибка оплаты'],['2','Миграция базы'],['4','Права доступа']]){
    const full=prepare(key,task)
    assert.equal(prepare(key,task,{lite:true}).replace('Для этой задачи выбран полный режим.\n',''),full)
  }
})
test('count unicode code points and normalize Windows line endings',()=>{
  assert.equal(lengthOf('я\r\n🚀'),3)
})
test('source and Codex instructions exist for all upstream skills',()=>{
  const {rows}=inventory()
  assert.ok(rows.length>=13)
  assert.ok(rows.every(r=>r.codex>0&&r.source>0))
})
test('CLI works from another directory',()=>{
  const file=fileURLToPath(new URL('./start.mjs',import.meta.url))
  const result=execFileSync(process.execPath,[file,'--lite','2','Фильтр','не работает'],{cwd:fileURLToPath(new URL('../skills/',import.meta.url)),encoding:'utf8'})
  assert.match(result,/Краткий запрос/)
  assert.match(result,/Фильтр не работает/)
})
