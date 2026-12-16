// Only navigation targets used by the member flow are valid destinations.
// Locale prefixes are re-applied by the client when it navigates.
export function returnPath(value) {
  const home='/dashboard'
  if(typeof value!=='string'||value.length>1500||!/^\/(?!\/)/.test(value)||/[\\\s]/.test(value))return home
  const u=new URL(value,'https://local.invalid')
  if(u.origin!=='https://local.invalid'||!/^\/(?:student|teaching|business|admin|apply|events|workspace|dashboard|account|application|notifications|preferences)(?:\/[\w-]+)*$/.test(u.pathname))return home
  for(const key of [...u.searchParams.keys()]){
    if(!['tab','lesson','track','status','section','stage','q','page','course'].includes(key))u.searchParams.delete(key)
  }
  return u.pathname+u.search+(/^#[\w-]+$/.test(u.hash)?u.hash:'')
}
export const withReturn=(path,target)=>target==='/dashboard'?path:path+(path.includes('?')?'&':'?')+'next='+encodeURIComponent(target)
