import {inventory,lengthOf,readSkill} from './context.mjs'
import {prepare} from './start.mjs'

const {rows,duplicates}=inventory()
console.log('# TokenLumo 0.6 · Аудит инструкций\n')
console.log('Размер файлов SKILL.md в символах после перевода CRLF в LF. Столбцы показывают две версии одного навыка и не суммируются.\n')
console.log('| Навык | skills | .agents/skills |\n|---|---:|---:|')
for(const row of rows) console.log('| '+[row.name,row.source,row.codex].join(' | ')+' |')
console.log('\nСовпадающих абзацев между исходными навыками после свёртки пробелов и переносов строк (от 80 символов) — '+duplicates.length+'. Смысловые повторы этот метод не выявляет.')
for(const d of duplicates) console.log('- '+d.skills.join(', ')+' — '+d.text)
console.log('\n## Контрольные запросы\n')
console.log('Полный режим учитывает текст запроса и по одной локальной Codex-версии каждого явно названного навыка. Краткий режим учитывает тот же состав, включая навыки при возврате в полный режим.\n')
console.log('| Задача | Эконом | Баланс | Максимум | Выбор в экономном профиле |\n|---|---:|---:|---:|---|')
for(const [key,task] of [
  ['2','Исправь опечатку в заголовке'],
  ['2','Фильтр не работает'],
  ['3','Измени цвет кнопки'],
  ['4','Проверь обработку пустого ответа'],
  ['2','Исправь автозапуск через реестр Windows'],
  ['1','Добавить историю разряда']
]){
  function measure(profile){
    const output=prepare(key,task,{profile})
    const header=output.split('\n').findIndex(line=>line.startsWith('Скопируйте'))
    if(header<0) throw Error('Missing prompt')
    const prompt=output.split('\n').slice(header+1).join('\n').trim()
    const files=[...output.matchAll(/^skills\/([\w-]+)\/SKILL.md$/gm)]
    const size=files.reduce((n,[,name])=>n+lengthOf(readSkill(name,'.agents/skills')),lengthOf(prompt))
    return {size,mode:files.length?'Полный':'Краткий'}
  }
  const compact=measure('economy')
  console.log('| '+[task,compact.size,measure('balanced').size,measure('max').size,compact.mode].join(' | ')+' |')
}
console.log('\nЭто модель объёма текста. Codex может автоматически подключить дополнительные инструкции. Сравнение не измеряет токены, стоимость и качество ответа. В кратком режиме нет полного процесса независимого ревью.')
