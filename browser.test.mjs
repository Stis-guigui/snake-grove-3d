import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const url=pathToFileURL(resolve('index.html')).href
await mkdir('.checks',{recursive:true})
const browser=await chromium.launch({
  channel:process.env.BROWSER_CHANNEL || (process.platform==='win32'?'msedge':undefined),
  args:['--enable-unsafe-swiftshader'],
})
try {
  const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true, isMobile:false})
  page.setDefaultTimeout(20000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{ if(msg.type()==='error') errors.push(msg.text().slice(0,180)) })
  page.on('request',r=>{ if(/^https?:/.test(r.url())) errors.push('Unexpected network dependency') })
  await page.context().setOffline(true)
  await page.goto(url)
  const phase=state=>page.locator('body[data-phase="'+state+'"]').waitFor()
  const button=id=>page.locator('#'+id)
  await phase('ready')
  await page.evaluate(()=>document.fonts.ready)
  async function layout(name,width,height) {
    await page.setViewportSize({width,height})
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
    const boxes=await page.evaluate(()=>Object.fromEntries(['h1','#scores','nav','#world','#primary','.controls'].map(selector=>{
      const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect()
      return [selector,[x,y,width,height].map(Math.round)]
    })))
    console.log(name,JSON.stringify(boxes))
    for(const [x,y,w,h] of Object.values(boxes)) assert.ok(x>=-1 && y>=-1 && x+w<=width+1 && y+h<=height+1)
    assert.ok(boxes['#world'][3]>160)
    assert.ok(boxes['#world'][1]+boxes['#world'][3]<=boxes['#primary'][1]+2)
    const png=await page.screenshot({path:'.checks/'+name+'.png'})
    const pixels=await page.evaluate(async base64=>{
      const img=new Image()
      img.src='data:image/png;base64,'+base64
      await img.decode()
      const canvas=document.createElement('canvas')
      canvas.width=img.width
      canvas.height=img.height
      const ctx=canvas.getContext('2d')
      ctx.drawImage(img,0,0)
      const field=document.getElementById('world').getBoundingClientRect()
      const image=ctx.getImageData(0,field.y,img.width,field.height)
      const counts={apple:0,snake:0,grass:0}
      for(let y=0;y<image.height;y++) for(let x=Math.floor(img.width*.2);x<img.width*.8;x++) {
        const i=(y*img.width+x)*4
        const r=image.data[i],g=image.data[i+1],b=image.data[i+2]
        if(g>140 && g>r*1.1 && g>b*1.45) counts.grass++
        if(r>180 && g<105 && b<108 && x>img.width*.5) counts.apple++
        if(r>210 && g>105 && g<226 && b<90 && y>image.height*.25 && y<image.height*.72) counts.snake++
      }
      return counts
    },png.toString('base64'))
    console.log('pixels',pixels)
    assert.ok(pixels.grass>2000 && pixels.snake>120 && pixels.apple>10)
  }
  await layout('desktop',1440,900)
  await button('sound').click()
  assert.equal(await button('sound').getAttribute('aria-label'),'开启声音')
  await button('camera').click()
  assert.equal(await button('camera').getAttribute('aria-label'),'切换立体视角')
  await button('guide').click()
  assert.ok(await button('rules').isVisible())
  await button('confirm').click()
  await button('primary').click()
  await phase('running')
  await page.waitForFunction(()=>document.getElementById('score').textContent==='10')
  await page.keyboard.press('Space')
  await phase('paused')
  const score=await button('score').textContent()
  assert.equal(score,await button('best').textContent())
  await page.keyboard.press('Space')
  await phase('running')
  await phase('lost')
  assert.ok(await button('panel').isVisible())
  await button('confirm').click()
  await phase('running')
  assert.equal(await button('score').textContent(),'0')
  await page.keyboard.press('w')
  await page.keyboard.press('Escape')
  await phase('paused')
  await page.reload()
  await phase('ready')
  assert.ok(Number(await button('best').textContent())>=10)
  assert.equal(await button('sound').getAttribute('aria-label'),'开启声音')
  await layout('phone',390,844)
  const session=await page.context().newCDPSession(page)
  for(const [type,y] of [['touchStart',390],['touchMove',325],['touchEnd',0]]) {
    await session.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:160,y}]:[]})
  }
  await phase('running')
  await page.keyboard.press('Escape')
  await phase('paused')
  await layout('landscape',844,390)
  await layout('compact',320,568)
  assert.deepEqual(errors,[])
  console.log('OK: standalone rendering, controls, pause/resume, records, restart and touch.')
} finally {
  await browser.close()
}
