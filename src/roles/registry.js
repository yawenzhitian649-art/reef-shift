import echo from './echo.js'
const roles=new Map()
export function register(role){
 if(!role.id||roles.has(role.id)||!['canUse','use','wins','onEvent'].every(k=>typeof role[k]==='function')) throw Error('Invalid role')
 roles.set(role.id,role)
}
register(echo)
export const lookup=id=>roles.get(id)
export function activate(p,time){
 const r=lookup(p.role)
 if(time<p.ready||!r.canUse(p)) return false
 r.use(p,time)
 p.ready=time+r.cooldown
 return true
}
