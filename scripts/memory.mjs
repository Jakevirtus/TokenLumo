import {readFileSync,writeFileSync,mkdirSync,renameSync,unlinkSync,rmdirSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {pathToFileURL} from 'node:url'

const versionPattern=/^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/
const limits={task:400,decision:500,next:400}
const folder=root=>join(root,'.ai-dev-memory')
function validate(entry){
  if(typeof entry?.version!=='string'||!versionPattern.test(entry.version)) throw Error('Укажите версию X.Y.Z, например 0.4.0.')
  for(const [key,max] of Object.entries(limits)){
    const value=entry[key]
    if(typeof value!=='string'||!value.trim()||value.length>max||/[\x00-\x1f\x7f]/u.test(value))
      throw Error('Поле '+key+' должно содержать одну строку до '+max+' символов.')
  }
}
function file(root,n){return join(folder(root),n+'.json')}
function count(root){
  let names
  try { names=readdirSync(folder(root)) }
  catch(e){if(e.code==='ENOENT') return 0; throw e}
  const indexes=names.filter(s=>s.endsWith('.json')).map(s=>Number(s.slice(0,-5))).sort((a,b)=>a-b)
  if(indexes.some((n,i)=>n!==i+1)) throw Error('Нарушена последовательность записей. Проверьте папку памяти.')
  return indexes.length
}
function read(root,n){
  const entry=JSON.parse(readFileSync(file(root,n),'utf8'))
  validate(entry)
  if(entry.rev!==n) throw Error('Неверный номер записи.')
  return entry
}
export function latest(root=process.cwd()){
  const n=count(root)
  return n?read(root,n):null
}
export function save(root,expected,fields){
  validate(fields)
  const previous=latest(root)
  if(expected!==(previous?.rev??0)) throw Error('Память изменилась. Выполните show и сверьте изменения.')
  if(previous){
    const old=previous.version.split('.').map(Number)
    const delta=fields.version.split('.').map((x,i)=>Number(x)-old[i])
    if(delta.find(x=>x!==0)<0) throw Error('Версия ниже сохранённой '+previous.version)
  }
  const {version,task,decision,next}=fields
  const entry={rev:expected+1,version,task,decision,next,time:new Date().toISOString()}
  mkdirSync(folder(root),{recursive:true})
  const temp=join(folder(root),randomUUID()+'.tmp')
  writeFileSync(temp,JSON.stringify(entry,null,2),{flag:'wx',mode:0o600,flush:true})
  try {
    // Serialize publication and recheck the revision after acquiring the lock.
    const lock=join(folder(root),'writing.lock')
    mkdirSync(lock)
    try{
      if(count(root)!==expected) throw Error('Память изменилась. Выполните show.')
      renameSync(temp,file(root,entry.rev))
    }finally{rmdirSync(lock)}
  } catch(e){
    if(e.code==='EEXIST') throw Error('Параллельная запись. Выполните show и повторите после сверки.')
    throw e
  } finally {try{unlinkSync(temp)}catch(e){if(e.code!=='ENOENT') throw e}}
  return entry
}
export function summary(e){
  if(!e) throw Error('Память пуста. Создайте первую запись командой save 0.')
  validate(e)
  return ['Запись '+e.rev+' · версия '+e.version,'Задача — '+e.task,'Решение — '+e.decision,'Далее — '+e.next].join('\n')
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [action='show',...args]=process.argv.slice(2)
  const root=process.cwd()
  try{
    if(action==='show'&&!args.length) console.log(summary(latest()))
    else if(action==='history'&&!args.length){
      const n=count(root)
      for(let i=1;i<=n;i++) console.log(summary(read(root,i))+'\n')
    } else if(action==='save'&&args.length===5&&/^\d+$/.test(args[0])){
      const [rev,version,task,decision,next]=args
      console.log(summary(save(root,Number(rev),{version,task,decision,next})))
    } else throw Error('memory.mjs show | history | save НОМЕР ВЕРСИЯ "Задача" "Решение" "Следующий шаг"')
  }catch(e){console.error(e.message);process.exitCode=1}
}
