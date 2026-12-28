import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { COLS, ROWS, directions } from './game.js'
import { makeIsland } from './island.js'
import { paintSky } from './sky.js'

const TAU = 2 * Math.PI
const softBox = new RoundedBoxGeometry(1,1,1,4,.32)
const sphere = new T.SphereGeometry(.5,24,16)
const materials = new Map()
function add(parent, geometry, color, x,y,z, w,h,d) {
  if (!materials.has(color)) materials.set(color, new T.MeshPhongMaterial({color, shininess:44, specular:0x252125}))
  const mesh = new T.Mesh(geometry,materials.get(color))
  mesh.castShadow = true
  mesh.position.set(x,y,z)
  mesh.scale.set(w,h,d)
  parent.add(mesh)
  return mesh
}
function headModel(scene) {
  const group = new T.Group()
  scene.add(group)
  const eyes = []
  add(group,softBox,0xffac09,0,0,0,1.25,1.03,1.19)
  add(group,softBox,0xffce45,0,-.18,.37,1.17,.63,.66)
  for(const side of [-1,1]) {
    const eye = new T.Group()
    eye.position.set(.351*side,.389,.277)
    group.add(eye)
    eyes.push(eye)
    add(eye,sphere,0xfffff3,0,.012,0,.455,.53,.49)
    add(eye,sphere,0x302634,-side*.013,.089,.139,.309,.36,.29)
    add(eye,sphere,0xffffff,-.046,.198,.238,.091,.091,.091)
    add(group,sphere,0xb35416,.157*side,.137,.546,.081,.053,.076)
    add(group,sphere,0xff6e40,side*.578,-.03,.368,.08,.15,.226)
  }
  const tongue = new T.Group()
  tongue.position.set(0,-.22,.58)
  group.add(tongue)
  add(tongue,softBox,0xf93945,0,0,.275,.154,.066,.55)
  for(const side of [-1,1]) add(tongue,softBox,0xf93945,.063*side,0,.575,.087,.065,.235).rotation.y=.49*side
  return { group, eyes, tongue }
}

function appleModel(scene) {
  const apple = new T.Group()
  scene.add(apple)
  for(const side of [-1,1])
    add(apple,sphere,0xff2322,.147*side,0,0,.81,1,.981).rotation.z=-.24*side
  add(apple,new T.CylinderGeometry(.067,.046,.45,9),0x784021,.024,.59,0,1,1,1).rotation.z=-.26
  const leaf = add(apple,sphere,0x42bc34,.257,.648,0,.59,.132,.315)
  leaf.rotation.z=.45
  add(apple,sphere,0xffebd3,-.304,.308,.308,.136,.192,.072).rotation.x=-.67
  add(apple,sphere,0xffbd98,-.215,.212,.421,.068,.076,.038)
  return apple
}

function shadowMaterial() {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d')
  const g=ctx.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#27400be0')
  g.addColorStop(.49,'#33551a80')
  g.addColorStop(1,'#33551a00')
  ctx.fillStyle=g
  ctx.fillRect(0,0,64,64)
  return new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,opacity:.84})
}

function starGeometry(){
  const star=new T.Shape()
  star.moveTo(0,.61)
  for (let i=1;i<=8;i++) {
    const r=i%2?.174:.61, a=i*Math.PI/4
    star.lineTo(r*Math.sin(a)*.76,r*Math.cos(a))
  }
  return new T.ShapeGeometry(star)
}

export function makeScene(canvas, sky) {
  const renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(24,1,1,70)
  const sun = new T.DirectionalLight(0xfff3ce, 2.06)
  sun.position.set(-7,15,6)
  sun.castShadow=true
  sun.shadow.mapSize.set(1536,1536)
  Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.2,far:42})
  sun.shadow.normalBias=.032
  sun.shadow.bias=-.00028
  sun.shadow.radius=2.1
  scene.add(sun,new T.HemisphereLight(0xfffeff,0xffdfcd,1.65))
  const rim = new T.DirectionalLight(0xd6fffe,.73)
  rim.position.set(5,6,-8)
  scene.add(rim)
  makeIsland(scene)
  const head = headModel(scene)
  const apple=appleModel(scene)
  const capacity=COLS*ROWS
  const bodies = new T.InstancedMesh(softBox,new T.MeshPhongMaterial({shininess:39,specular:0x38220b}),capacity)
  const spots = new T.InstancedMesh(sphere,new T.MeshLambertMaterial({color:0xffed78}),capacity)
  const shade = new T.InstancedMesh(new T.PlaneGeometry(1,1),shadowMaterial(),capacity+1)
  bodies.castShadow=true
  for(let i=0;i<capacity;i++) bodies.setColorAt(i,new T.Color(i%2?0xffbc0c:0xffa410))
  for (const mesh of [bodies,shade,spots]) {
    mesh.frustumCulled=false
    scene.add(mesh)
  }
  const sparkle=starGeometry()
  const sparkles = Array.from({length:14},(_,i)=>{
    const mesh=new T.Mesh(sparkle,new T.MeshBasicMaterial({color:i%2?0xffffc8:0xffed56,side:T.DoubleSide}))
    scene.add(mesh)
    return mesh
  })
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
  const aux = new T.Object3D()
  function place(mesh,index,x,y,z,w,h,d,rx=0) {
    aux.position.set(x,y,z)
    aux.scale.set(w,h,d)
    aux.rotation.set(rx,0,0)
    aux.updateMatrix()
    mesh.setMatrixAt(index,aux.matrix)
  }
  let top=false, angle, width, height, goal
  function frameCamera() {
    const s=Math.sin(angle), c=Math.cos(angle), distance=32
    camera.position.set(0,distance*s,distance*c)
    camera.lookAt(0,0,0)
    camera.aspect=width/height
    // Fit the tops of the pines and the near edge of the soil in both views.
    const projectY=(y,z)=>(y*c-z*s)/(distance-y*s-z*c)
    const high=Math.max(projectY(3.72,-5.87),projectY(4.3,-4.66))
    const low=projectY(-1.89,6.1)
    const extent=Math.max((high-low)*.527,8.82/(distance-6.14*c-.8*s)/camera.aspect)
    camera.fov=2*Math.atan(extent)*180/Math.PI
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[9]=(low+high)/(2*extent)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
  function resize() {
    width=Math.max(1,canvas.clientWidth)
    height=Math.max(1,canvas.clientHeight)
    renderer.setSize(width,height,false)
    paintSky(sky)
    goal=top ? 1.495 : width/height < 1.1 ? 1.04 : .807
    angle=goal
    frameCamera()
  }
  function toggleView() {
    top=!top
    goal=top ? 1.495 : width/height<1.1 ? 1.04 : .807
    return top
  }
  resize()
  let burst, facing=Math.PI/2
  function feast([x,z],time) {
    if (!reduced) burst={x:x-7,z:z-5,time}
  }
  function draw(game,previous,progress,time,dt) {
    if (angle!==goal) {
      angle += (goal-angle)*Math.min(1,dt/84)
      if (reduced || Math.abs(goal-angle)<.001) angle=goal
      frameCamera()
    }
    const t=reduced?0:time*.001
    const {snake}=game
    const [dx,dz]=directions[game.facing]
    const target=Math.atan2(dx,dz)
    const diff=target-facing
    facing += Math.atan2(Math.sin(diff),Math.cos(diff)) * (reduced || game.phase==='ready'?1:Math.min(1,dt/36))
    // A moving segment interpolates between consecutive grid positions only.
    const f=reduced ? 1 : Math.min(1,progress*1.16)
    for (let i=0;i<snake.length;i++){
      const end=snake[i], start=previous[i]??end
      const x=start[0]+(end[0]-start[0])*f-7, z=start[1]+(end[1]-start[1])*f-5
      const size=i===0?1.22:Math.min(1,.52+.205*(snake.length-1-i))
      place(shade,i,x+.07,.014,z,1.54*size,1.54*size,1,-Math.PI/2)
      if (!i) {
        head.group.position.set(x,.644+Math.sin(t*3)*.024,z)
        head.group.rotation.y=facing
        for (const eye of head.eyes) eye.scale.y=Math.max(.12,Math.min(1,Math.abs(t%4.5-3.5)*9))
        head.tongue.scale.z=.79+.2*Math.sin(t*8)
        continue
      }
      const bounce=.016*Math.sin(t*3-i*.63)
      place(bodies,i-1,x,.465*size+bounce,z,1.013*size,.91*size,1.013*size)
      place(spots,i-1,x,.915*size+bounce,z,.318*size,.039,.265*size)
    }
    bodies.count=spots.count=snake.length-1
    shade.count=snake.length+Number(!!game.apple)
    apple.visible=!!game.apple
    if(game.apple) {
      const [ax,az]=game.apple
      apple.position.set(ax-7,.714+.068*Math.sin(t*3.4),az-5)
      apple.rotation.y=.22*Math.sin(t*1.8)
      place(shade,snake.length,ax-6.95,.012,az-5,1.62,1.62,1,-Math.PI/2)
    }
    for(const mesh of [bodies,spots,shade]) mesh.instanceMatrix.needsUpdate=true
    const age=burst?(time-burst.time)/530:1
    sparkles.forEach((star,i)=>{
      star.quaternion.copy(camera.quaternion)
      if(i<3) {
        star.visible=apple.visible
        star.position.copy(apple.position)
        star.position.x+=[-.72,.72,.58][i]
        star.position.z+=[-.27,.3,-.69][i]
        star.position.y+=[.4,.14,.27][i]
        star.scale.setScalar(.193+.103*Math.sin(t*5+i*3))
      } else {
        star.visible=age<1
        if (!star.visible) return
        const a=i*TAU/11
        const radius=.2+age*1.55
        star.position.set(burst.x+Math.cos(a)*radius,.7+3.4*age*(1-age),burst.z+Math.sin(a)*radius)
        star.scale.setScalar((1-age)*.37)
        star.rotateZ(a+age*3)
      }
    })
    renderer.render(scene,camera)
  }
  return {draw,resize,toggleView,feast}
}
