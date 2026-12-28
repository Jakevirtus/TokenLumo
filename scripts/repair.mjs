import {spawnSync} from 'node:child_process'
import {realpathSync,readFileSync,writeFileSync,renameSync,unlinkSync} from 'node:fs'
import {resolve,relative,isAbsolute,sep} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {randomUUID} from 'node:crypto'

export function repair(check,fix,limit=2){
  if(!Number.isInteger(limit)||limit<1||limit>3) throw Error('Допустимо от 1 до 3 попыток.')
  for(let attempts=0; ; attempts++){
    const status=check()
    if(status===0) return {passed:true,attempts}
    if(status!==1) throw Error('Проверка прервана, код '+status)
    if(attempts===limit) return {passed:false,attempts}
    const result=fix()
    if(result!==0) throw Error('Исправление прервано, код '+result)
  }
}

function script(name){
  const file=realpathSync(resolve(name))
  const rel=relative(realpathSync(process.cwd()),file)
  if(isAbsolute(rel)||rel==='..'||rel.startsWith('..'+sep)||!/[.](cjs|mjs|js)$/i.test(file))
    throw Error('Укажите локальный JS-файл внутри проекта.')
  return ()=> {
    const run=spawnSync(process.execPath,[file],{stdio:'inherit',timeout:60000})
    if(run.error) throw run.error
    if(run.signal) throw Error('Процесс остановлен: '+run.signal)
    return run.status
  }
}

function audit(){
  const target=fileURLToPath(new URL('../AUDIT.ru.md',import.meta.url))
  const generator=fileURLToPath(new URL('audit.mjs',import.meta.url))
  let expected
  return [()=>{
    expected=readFileSync(target,'utf8')
    const run=spawnSync(process.execPath,[generator],{encoding:'utf8',timeout:60000})
    if(run.error) throw run.error
    if(run.status!==0) throw Error(run.stderr||'Ошибка генератора отчёта.')
    const actual=run.stdout.replaceAll('\r\n','\n')
    if(expected.replaceAll('\r\n','\n')===actual) return 0
    expected=actual
    return 1
  },()=>{
    const tmp=target+'.'+randomUUID()+'.tmp'
    writeFileSync(tmp,expected,{flag:'wx',flush:true})
    try {renameSync(tmp,target)}
    catch(e){unlinkSync(tmp);throw e}
    return 0
  }]
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const args=process.argv.slice(2)
    if(args.length===1 && args[0]==='--help'){
      console.log('node scripts/repair.mjs --audit\nnode scripts/repair.mjs check.mjs fix.mjs [1..3]\nКоды проверки: 0 — готово, 1 — нужна правка, остальные — остановка. Используйте только доверенные скрипты.')
    }else{
      let result
      if(args.length===1 && args[0]==='--audit') result=repair(...audit(),1)
      else if(args.length===2||args.length===3){
        const [check,fix,limit='2']=args
        result=repair(script(check),script(fix),Number(limit))
      }else throw Error('Справка: node scripts/repair.mjs --help')
      console.log(result.passed?'Проверка пройдена.':'Лимит исчерпан. Требуется разбор.','Попыток исправления:',result.attempts)
      if(!result.passed) process.exitCode=1
    }
  }catch(e){console.error(e.message);process.exitCode=2}
}
