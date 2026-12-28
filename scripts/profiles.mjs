export const profiles = {
  economy:'Эконом',
  balanced:'Баланс',
  max:'Максимум'
}

export function selectProfile(profile, lite=false){
  if(profile===undefined) return lite?'economy':'balanced'
  if(!Object.hasOwn(profiles,profile)) throw Error('Выберите профиль economy, balanced или max.')
  if(lite && profile!=='economy') throw Error('--lite совместим только с economy.')
  return profile
}

const extra = {
  1:'Опиши альтернативы, критерии приёмки и нерешённые вопросы. Ограничься планом.',
  2:'Проверь граничные случаи и связанные сценарии. Перечисли выполненные проверки, их результаты и оставшиеся риски.',
  3:'Сравни макет до и после на разных экранах. Приведи результаты проверки клавиатурной навигации и контраста.',
  4:'Проследи затронутые вызовы, оцени покрытие тестами и расположи замечания по серьёзности. Укажи пробелы в доказательствах.'
}
export function expand(key,skills){
  if(key==='2'&&!skills.includes('code-reviewing')) skills.push('code-reviewing')
  if(key==='3') skills.push('layout-reviewing')
  return extra[key]
}
