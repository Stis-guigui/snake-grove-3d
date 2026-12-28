import { newGame, turn, step, interval } from './game.js'
import { makeScene } from './scene.js'

const get=id=>document.getElementById(id)
const panel=get('panel')
const action=get('primary')
const sound=get('sound')
const camera=get('camera')
const icon=(button,name)=>button.querySelector('use').setAttribute('href','#'+name)
function label(button,text) {
  button.setAttribute('aria-label',text)
  button.title=text
}
function load(key) {
  try { return localStorage.getItem('grove.'+key) } catch { return null }
}
function save(key,value) {
  try { localStorage.setItem('grove.'+key,value) } catch { /* Play without persistent storage. */ }
}

let audio, muted=load('mute')==='true'
function showSound() {
  icon(sound, muted?'quiet':'loud')
  label(sound, muted?'开启声音':'静音')
}
function effect(type) {
  if (muted || !window.AudioContext) return
  try {
    audio ??= new AudioContext()
    if(audio.state==='suspended') audio.resume()
    const osc=audio.createOscillator(), gain=audio.createGain()
    const [start,end,length]={
      eat:[500,1450,.115],click:[385,625,.08],loss:[320,73,.32],win:[260,1450,.38],
    }[type]
    const t=audio.currentTime
    osc.type=type==='loss'?'triangle':'sine'
    osc.frequency.setValueAtTime(start,t)
    osc.frequency.exponentialRampToValueAtTime(end,t+length)
    gain.gain.setValueAtTime(.001,t)
    gain.gain.exponentialRampToValueAtTime(.115,t+.012)
    gain.gain.exponentialRampToValueAtTime(.001,t+length)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t+length)
  } catch { /* Audio may be disabled by the browser. */ }
}
let toastId
function notice(message) {
  const toast=get('toast')
  toast.textContent=message
  toast.hidden=false
  clearTimeout(toastId)
  toastId=setTimeout(()=>toast.hidden=true,1250)
}
function init(scene) {
  let best=Number(load('best'))||0
  let game=newGame(), previous=game.snake, elapsed=0, last=0, progress=1
  let mode='', newRecord=false, lastRender=0

  function update() {
    const running=game.phase==='running', paused=game.phase==='paused'
    document.body.dataset.phase=game.phase
    get('score').textContent=game.score
    get('best').textContent=best
    get('reset').hidden=!(running||paused)
    icon(action,running?'pause':'play')
    action.querySelector('span').textContent=running?'暂停':paused?'继续游戏':'开始游戏'
  }
  function run() {
    game.phase='running'
    last=performance.now()
    effect('click')
    update()
  }
  function pause() {
    if(game.phase!=='running') return
    game.phase='paused'
    update()
  }
  function toggle() {
    if(game.phase==='running') pause()
    else if(game.phase==='ready' || game.phase==='paused') run()
  }
  function restart() {
    game=newGame()
    previous=game.snake
    progress=1
    newRecord=false
    elapsed=0
    run()
  }
  function dialog(kind, title, message, confirm) {
    mode=kind
    get('title').textContent=title
    get('rules').hidden=kind!=='help'
    get('result').hidden=!message
    get('result').textContent=message
    get('confirm').textContent=confirm
    panel.showModal()
  }
  function closePanel(replay) {
    panel.close()
    if (mode==='end') {
      if(replay) restart()
      else {
        game=newGame()
        previous=game.snake
        elapsed=0
        progress=1
        newRecord=false
        update()
      }
    }
    mode=''
    action.blur()
  }
  function tick(now) {
    previous=game.snake
    const event=step(game)
    if (event==='eat') {
      scene.feast(game.snake[0],now)
      effect(game.phase==='won'?'win':'eat')
      if(game.score>best) {
        best=game.score
        newRecord=true
        save('best',best)
      }
      update()
    }
    if(game.phase==='lost'||game.phase==='won') {
      if(game.phase==='lost') effect('loss')
      const reason=event==='wall'?'撞到边缘了':event==='self'?'咬到自己了':'填满了整座小岛！'
      update()
      dialog('end', game.phase==='won'?'挑战成功！':'游戏结束',reason+'\n本局得分  '+game.score+(newRecord?'  ·  新纪录！':''),'再玩一局')
    }
  }
  function frame(now) {
    const dt=Math.min(125,Math.max(0,now-last))
    last=now
    if(game.phase==='running') {
      elapsed+=dt
      const pace=interval(game)
      if (elapsed>=pace) {
        elapsed-=pace
        tick(now)
      }
      progress=previous===game.snake?1:elapsed/interval(game)
    }
    // Idle screens need fewer frames, especially on mobile.
    if(game.phase==='running' || now-lastRender>=32) {
      scene.draw(game,previous,progress,now,now-lastRender)
      lastRender=now
    }
    requestAnimationFrame(frame)
  }

  function steer(dir) {
    if (panel.open) return
    if (game.phase==='ready' && dir!=='left') run()
    turn(game,dir)
  }
  const keys={ArrowUp:'up',ArrowRight:'right',ArrowDown:'down',ArrowLeft:'left',KeyW:'up',KeyD:'right',KeyS:'down',KeyA:'left'}
  document.addEventListener('keydown',e=>{
    if (e.altKey||e.ctrlKey||e.metaKey||panel.open) return
    if (keys[e.code]) {
      e.preventDefault()
      if (!e.repeat) steer(keys[e.code])
    } else if (e.code==='Space') {
      if(document.activeElement.tagName==='BUTTON' && document.activeElement.matches(':focus-visible')) return
      e.preventDefault()
      if(!e.repeat) toggle()
    } else if(e.code==='Escape') pause()
    else if(e.code==='KeyC'&&!e.repeat) camera.click()
  })
  let swipe=null
  const area=document.querySelector('main')
  area.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.target.closest('button')||panel.open) return
    swipe={x:e.clientX,y:e.clientY,id:e.pointerId}
    area.setPointerCapture(e.pointerId)
  })
  area.addEventListener('pointermove',e=>{
    if(!swipe || swipe.id!==e.pointerId) return
    const x=e.clientX-swipe.x,y=e.clientY-swipe.y
    if(Math.max(Math.abs(x),Math.abs(y))<20) return
    steer(Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up'))
    swipe.x=e.clientX
    swipe.y=e.clientY
  })
  area.addEventListener('lostpointercapture',()=>swipe=null)
  window.addEventListener('blur',pause)
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) pause() })
  window.addEventListener('resize',scene.resize)
  action.onclick=toggle
  get('reset').onclick=restart
  get('guide').onclick=()=>{
    pause()
    dialog('help','玩法说明','','知道了')
  }
  sound.onclick=()=>{
    muted=!muted
    save('mute',muted)
    showSound()
    effect('click')
  }
  camera.onclick=()=>{
    const top=scene.toggleView()
    label(camera,top?'切换立体视角':'切换俯视视角')
    notice(top?'俯视视角':'立体视角')
  }
  for (const b of document.querySelectorAll('button')) {
    b.addEventListener('click',e=>{ if (e.detail) b.blur() })
  }
  get('confirm').onclick=()=>closePanel(true)
  panel.oncancel=e=>{e.preventDefault(); closePanel(false)}
  showSound()
  update()
  requestAnimationFrame(frame)
}
const world=get('world')
if (!world.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})) {
  get('title').textContent='需要 WebGL 2'
  get('rules').hidden=get('confirm').hidden=true
  get('result').textContent='请在浏览器中开启图形加速，或换用新版 Edge、Chrome、Firefox 或 Safari。'
  panel.showModal()
  panel.oncancel=e=>e.preventDefault()
} else init(makeScene(world,get('sky')))
