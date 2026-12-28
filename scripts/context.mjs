import {readFileSync,readdirSync} from 'node:fs'

export const lengthOf = text => Array.from(text.replaceAll('\r\n','\n')).length
const root = new URL('../',import.meta.url)
export function readSkill(name,folder='skills'){
  return readFileSync(new URL(folder+'/'+name+'/SKILL.md',root),'utf8').replaceAll('\r\n','\n')
}

export function inventory(){
  const paragraphs = new Map()
  const rows = readdirSync(new URL('skills/',root),{withFileTypes:true})
    .filter(d=>d.isDirectory()).map(({name})=>{
      const source=readSkill(name)
      const runtime=readSkill(name,'.agents/skills')
      for(const block of source.split(/\n\s*\n/)){
        const normalized=block.replace(/\s+/gu,' ').trim()
        if(lengthOf(normalized)<80) continue
        if(!paragraphs.has(normalized)) paragraphs.set(normalized,new Set())
        paragraphs.get(normalized).add(name)
      }
      return {name,source:lengthOf(source),codex:lengthOf(runtime)}
    })
  const duplicates=[...paragraphs].filter(([,owners])=>owners.size>1)
    .map(([text,owners])=>({text,skills:[...owners]}))
  return {rows,duplicates}
}

const common='Прочитай правила проекта и затронутый фрагмент с его зависимостями. Если обнаружишь риск для данных, доступа или системных настроек, остановись до правок и предложи полный разбор.'
const instructions={
  2:'Воспроизведи ошибку. Для нетривиальной правки сначала согласуй план. Исправь только причину. Для изменения поведения проверь регрессию на минимальном примере и выполни подходящие проверки проекта.',
  3:'Меняй только оформление. Сравни результат до и после на узком и широком экране, проверь читаемость и фокус клавиатуры.',
  4:'Файлы не меняй. Проверь изменения и их вызовы. Для каждой проблемы укажи файл, строку, условия и последствия. Отдели предположения от подтверждённых ошибок.'
}
export function brief(key,level,task){
  if(!['S','M'].includes(level)||!Object.hasOwn(instructions,key)) return null
  const localCopy=key==='2' && level==='S' && /опечатк|запятую/iu.test(task)
  return [common,localCopy?'Исправь только указанный текст. Проверь его в контексте и сверь изменения.':instructions[key],
    'Кратко сообщи по-русски, что проверено и что осталось непроверенным.',
    'Задача: '+task.trim()].join('\n')
}
