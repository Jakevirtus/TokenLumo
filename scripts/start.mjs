import {selectProfile,profiles,expand} from './profiles.mjs'
import {latest,summary} from './memory.mjs'
import {assess, guidance} from './complexity.mjs'
import {brief,lengthOf,readSkill} from './context.mjs'
import {createInterface} from 'node:readline/promises'
import {pathToFileURL} from 'node:url'

const routes = {
  '1': ['Продумать новую функцию', 'user-spec-planning'],
  '2': ['Исправить ошибку', 'code-writing', 'test-master'],
  '3': ['Изменить внешний вид', 'layout-writing'],
  '4': ['Проверить код', 'code-reviewing']
}
export function prepare(key, task, {lite=false,profile}={}) {
  if (!Object.hasOwn(routes,key) || !task?.trim()) throw Error('Выберите пункт 1–4 и опишите задачу.')
  const mode=selectProfile(profile,lite)
  const [label,...skills] = routes[key]
  const {level,reason} = assess(key, task)
  if (key==='2' && level==='S' && /опечатк|запятую/iu.test(task)) skills.splice(skills.indexOf('test-master'),1)
  if (key==='2' && level==='L') skills.push('code-reviewing')
  const detail=mode==='max'?expand(key,skills):null
  const short=mode==='economy' && brief(key,level,task)
  if(short) return [label,'Сложность '+level+' — '+reason,
    'Краткий запрос с задачей, символов: '+lengthOf(short),
    'Скопируйте в Codex. Полный процесс ревью не включён.','',short].join('\n')
  const files = skills.map(s => 'skills/'+s+'/SKILL.md')
  const size = skills.reduce((n,name)=>n+lengthOf(readSkill(name)),0)
  return [label, ...(mode==='economy'?['Для этой задачи выбран полный режим.']:[]), 'Сложность '+level+' — '+reason, ...files, 'Объём инструкций в символах: '+size, '',
    'Скопируйте запрос в Codex с подключёнными навыками проекта:',
    'Используй '+skills.map(s=>'$'+s).join(' и ')+'. Задача: '+task.trim(),
    key==='4'?'Покажи замечания с примерами. Файлы не меняй.':key==='1'?'Сначала уточни требования. Код пока не меняй.':'Проверь результат и кратко объясни, что изменилось.',
    guidance[level], ...(detail?[detail]:[]),
    'Отвечай простыми словами по-русски.'].join('\n')
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const ui=createInterface({input:process.stdin,output:process.stdout})
  try {
    const args=process.argv.slice(2)
    if(args[0]==='--help'){
      console.log('TokenLumo 0.6.0\nnode scripts/start.mjs [--profile economy|balanced|max] [--resume] [номер] [задача]\nЭконом — кратко для S/M. Баланс — обычный режим. Максимум — расширенные проверки.\n--lite означает --profile economy.')
      process.exitCode=0
    }else await run(args)
  } catch(e) { console.error(e.message); process.exitCode=1 }
  finally { ui.close() }

  async function run(args){
    const flags=new Set()
    let profile
    while(args[0]?.startsWith('--')){
      const flag=args.shift()
      if(flag==='--profile'){
        if(profile!==undefined) throw Error('Укажите профиль один раз.')
        profile=selectProfile(args.shift()??'')
        continue
      }
      if(!['--lite','--resume'].includes(flag)) throw Error('Неизвестный параметр '+flag)
      flags.add(flag)
    }
    const mode=selectProfile(profile,flags.has('--lite'))
    const entry=flags.has('--resume')?latest():null
    if(flags.has('--resume')&&!entry) throw Error('Память пуста. Сначала выполните memory.mjs save 0 с параметрами.')
    let [key,...words]=args
    if (!key) {
      for (const [k,[label]] of Object.entries(routes)) console.log(k+'. '+label)
      key=(await ui.question('Что хотите сделать? ')).trim()
    }
    const task=words.join(' ') || entry?.next || await ui.question('Опишите задачу своими словами: ')
    const output=prepare(key,task,{profile:mode})
    console.log('Профиль — '+profiles[mode])
    if(entry){
      const note='\nСправка из локальной памяти проекта. Проверь актуальность по коду.\n'+summary(entry)
      console.log(output.replace(/Краткий запрос с задачей, символов: (\d+)/,(_,n)=>
        'Краткий запрос с памятью, символов: '+(Number(n)+lengthOf(note)))+note)
    }else console.log(output)
  }
}
