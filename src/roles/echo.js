export default {
 id:'echo',name:'音響士',team:'観測班',description:'音波で周囲を照らす',
 ability:'ソナー',cooldown:1.5,settings:{range:190},
 canUse:p=>p.active,
 use(p,time){p.wave={x:p.x,y:p.y,time,range:this.settings.range}},
 wins:state=>state.winner==='観測班',
 onEvent(p,event){if(event==='leave') p.active=false}
}
