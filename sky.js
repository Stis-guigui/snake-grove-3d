// The distant scenery is painted once per resize. The island lives in WebGL.
export function paintSky(canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight
  const scale = Math.min(devicePixelRatio, 2)
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  const u = Math.min(w / 1200, h / 800)
  const gradient = (y, bottom, colors) => {
    const g = ctx.createLinearGradient(0, y, 0, bottom)
    colors.forEach(([at, color]) => g.addColorStop(at, color))
    return g
  }
  ctx.fillStyle = gradient(0, h, [[0, '#62c9fa'], [.37, '#a2e6fc'], [.7, '#e0fbf7'], [1, '#86cedd']])
  ctx.fillRect(0, 0, w, h)
  let seed = 7
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const poly = (color, ...points) => {
    ctx.fillStyle = color
    ctx.beginPath()
    points.forEach(([x, y]) => ctx.lineTo(x, y))
    ctx.closePath()
    ctx.fill()
  }
  function cloud(x, y, size) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size, size)
    ctx.fillStyle = gradient(-50, 22, [[0, '#ffffff'], [.58, '#f8feff'], [1, '#c4f1fb']])
    ctx.beginPath()
    ctx.moveTo(-102, 15)
    ctx.bezierCurveTo(-117, -4, -87, -25, -67, -19)
    ctx.bezierCurveTo(-66, -71, 1, -75, 12, -32)
    ctx.bezierCurveTo(31, -52, 65, -38, 64, -13)
    ctx.bezierCurveTo(94, -20, 112, 6, 99, 16)
    ctx.bezierCurveTo(72, 26, -86, 25, -102, 15)
    ctx.fill()
    ctx.restore()
  }
  cloud(.045*w, .28*h, 1.66*u)
  cloud(.24*w, .198*h, .56*u)
  cloud(.88*w, .228*h, .95*u)
  cloud(1.006*w, .37*h, 1.36*u)
  cloud(.09*w, .48*h, .8*u)
  cloud(.72*w, .32*h, .38*u)
  // Pairs of birds over the valley
  for (const [x, y, size] of [[.164,.34,1],[.19,.32,.6],[.846,.385,1.1],[.868,.357,.7]]) {
    ctx.save()
    ctx.translate(x*w,y*h)
    ctx.scale(size*u,size*u)
    ctx.strokeStyle='#459cbd'
    ctx.lineWidth=2.8
    ctx.lineCap='round'
    ctx.beginPath()
    ctx.moveTo(-11,-4)
    ctx.quadraticCurveTo(-5,-5,0,2)
    ctx.quadraticCurveTo(5,-5,11,-4)
    ctx.stroke()
    ctx.restore()
  }
  function pine(x, y, height, left, right) {
    for (let j=0; j<3; j++) {
      const top = y - height * (.53 + j * .23)
      const r = height * (.25 - j * .038)
      const b = top + height * (.46 - .03 * j)
      poly(left, [x,top], [x-r,b], [x,b+r*.14])
      poly(right, [x,top], [x,b+r*.14], [x+r,b])
    }
  }
  const ridge = (x, layer) => h * (.47 + .173 * layer + .17 * Math.sin(Math.PI*x/w)) + 26*u*Math.sin(x/(80*u)+layer*1.9)
  for (let layer=0; layer<3; layer++) {
    const colors = [['#8ed8e8','#b1e8e7'], ['#66c3cc','#a9e3da'], ['#45acac','#83dbbf']][layer]
    ctx.fillStyle = gradient(h*.52, h, [[0,colors[0]],[1,colors[1]]])
    ctx.beginPath()
    ctx.moveTo(0,h)
    for(let x=0; x<=w+24; x+=24) ctx.lineTo(x,ridge(x,layer))
    ctx.lineTo(w,h)
    ctx.fill()
    if (layer) for (let x=-12; x<w+24; x+=u*(10+rand()*22)) {
      pine(x,ridge(x,layer)+25*u, u*(48+rand()*70)*layer,colors[0],layer===1?'#66beca':'#3ca7a8')
    }
  }
  const mist = gradient(.59*h,h,[[0,'#f4ffff00'],[.84,'#d1f9f5a8'],[1,'#c4f1f4ed']])
  ctx.fillStyle = mist
  ctx.fillRect(0,0,w,h)
  for (let side=0; side<2; side++) {
    ctx.save()
    if(side){ctx.translate(w,0);ctx.scale(-1,1)}
    for(const [x,size,light,dark] of [[.13,204,'#5ac7ac','#45b3a6'],[.067,291,'#32aa93','#23978e'],[-.014,386,'#16947e','#127f78']]) {
      pine(w*x, h+72*u, (size+rand()*60)*u,light,dark)
    }
    ctx.restore()
  }
}
