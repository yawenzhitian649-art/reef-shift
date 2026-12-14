import {draw} from '../ui/render.js'
import {bay} from '../maps/bay.js'
import {move,spawn} from '../player/move.js'
import {controls} from '../input/control.js'
import {lookup,activate} from '../roles/registry.js'
import {checks} from '../tasks/checks.js'
import {makeCode} from '../network/local.js'
const $=s=>document.querySelector(s)
const form=$('form'),hud=$('aside'),cap=$('select'),code=$('#code'),button=$('#pulse')
let player,last=0,previous=''
for(let i=4;i<=15;i++)cap.add(new Option('定員　'+i+'人',i))
function menu(mode){
 $('section').hidden=!!mode
 form.hidden=!mode
 $('h1').hidden=!!mode
 $('strong').textContent=mode==='create'?'ルーム作成':'ルーム参加'
 code.hidden=code.disabled=mode==='create'
 cap.hidden=!code.hidden
}
$('#create').onclick=()=>menu('create')
$('#join').onclick=()=>menu('join')
$('#back').onclick=()=>menu()
function pulse(){
 if(player)activate(player,performance.now()/1000)
}
button.onpointerdown=pulse
button.onclick=e=>{if(!e.detail)pulse()}
const input=controls($('#stick'),pulse)
form.onsubmit=e=>{
 e.preventDefault()
 player=spawn(bay,$('#nick').value.trim()||'ミナト')
 $('b').textContent=(code.disabled?makeCode()+' · 1/'+cap.value:code.value.toUpperCase())+' · 体験版'
 $('main').hidden=true
 hud.hidden=false
 previous=''
}
$('#exit').onclick=()=>{
 lookup(player.role).onEvent(player,'leave')
 player=null
 input.reset()
 hud.hidden=true
 $('main').hidden=false
 menu()
}
function frame(ms){
 const t=ms/1000
 if(player){
  move(player,bay,input.read(),t-last)
  const done=[player.steps>0,!!player.wave],wait=Math.max(0,Math.ceil(player.ready-t))
  const key=done.join()+wait
  if(previous!==key){
   $('#tasks').innerText=checks.map((s,i)=>(done[i]?'✓ ':'○ ')+s).join('\n')
   $('progress').value=done.filter(Boolean).length
   button.innerText='◎\n'+(wait?wait+'秒':lookup(player.role).ability)
   previous=key
  }
 }
 draw(t,player,bay)
 last=t
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
