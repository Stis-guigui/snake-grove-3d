import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { COLS, ROWS } from './game.js'

// Keep the entire garden in a handful of draw calls, including the flowers.
export function makeIsland(scene) {
  let seed = 83
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const pick = (...values) => values[Math.floor(rand() * values.length)]
  const shapes = {
    cube: new T.BoxGeometry(),
    soft: new RoundedBoxGeometry(1, 1, 1, 2, .105),
    bush: new T.DodecahedronGeometry(.5, 0),
    hill: new T.ConeGeometry(.5, 1, 8),
    trunk: new T.CylinderGeometry(.44, .5, 1, 8),
    ball: new T.SphereGeometry(.5, 10, 8),
  }
  shapes.hill = shapes.hill.toNonIndexed()
  shapes.hill.computeVertexNormals()
  const batches = new Map()
  const obj = new T.Object3D()
  function put(type, color, x, y, z, w, h, d, spin=0, tilt=0) {
    obj.position.set(x,y,z)
    obj.scale.set(w,h,d)
    obj.rotation.set(0,spin,tilt)
    obj.updateMatrix()
    if (!batches.has(type)) batches.set(type, [])
    batches.get(type).push([obj.matrix.clone(), color])
  }
  // Grassy rim, checkerboard, exposed layers of soil.
  put('soft',0x82462e,0,-.98,0,16.08,1.15,12.08)
  put('soft',0x5dad32,0,-.31,0,16.36,.54,12.36)
  put('soft',0x83cc3a,0,-.155,0,16.27,.23,12.27)
  put('soft',0x418a33,0,-.062,0,15.18,.09,11.18)
  for(let i=0; i<16; i++) {
    const height = .9 + .37*rand()
    put('soft',pick(0xbb6836,0xbf713c,0xaa5e31),i-7.5,-.92,5.64,1.035,height, .78)
    put('soft',pick(0x68ad2b,0x6db82c,0x62b138),i-7.5,-.4,5.84,1.03,.26+.44*rand(),.55)
    for(let j=0;j<3;j++) {
      const size = .07+.22*rand()
      put('soft',pick(0xef9853,0x95512f,0xdd8140),i-7.87+rand()*.79,-.79-.51*rand(),6.034,size,size*.65,.045,0,rand()*.2)
    }
    if(rand()>.44) put('soft',0x95512f,i-7.5,-1.45,5.42,.9,.34+rand()*.45,.95)
  }
  for(let x=0; x<COLS; x++) for(let z=0; z<ROWS; z++) {
    put('cube', (x+z)%2 ? 0x98d94b : 0xb4e75e, x-7,-.03,z-5,1.001,.06,1.001)
    if (rand()>.6) {
      const px=x-7.35+.7*rand(), pz=z-5.35+.7*rand()
      for(let j=0;j<3;j++) put('cube', (x+z)%2 ? 0xabe858 : 0xc0ef70, px+j*.09,.002,pz+.1*rand(),.055,.002,.08+.07*rand(),rand())
    }
  }
  function tree(x,z,s) {
    put('trunk',0x874728,x,.39*s,z,.395*s,.97*s,.395*s)
    for(let k=0; k<3; ++k) {
      const w = (1.94-k*.35)*s
      const c = [0x0a8564,0x12a85f,0x48c65a][k]
      put('hill',c,x,(1.17+k*.57)*s,z,w,1.52*s,w,k*.63)
    }
  }
  function bush(x,z,s) {
    put('bush',pick(0x3bb444,0x21a557,0x68ca36,0x2ba456),x,s*.23,z,s,s*.81,s,rand())
    put('bush',pick(0x9bde30,0x77cd29),x-s*.35,s*.13,z+.11,.56*s,.55*s,.58*s,rand())
  }
  function flower(x,z,s) {
    put('trunk',0x318e3d,x,.15*s,z,.055*s,.33*s,.055*s)
    const petals = pick(0xffffff,0xffffe6,0xffed54,0xffb7ad)
    for(let j=0;j<5;j++) {
      const a=j*Math.PI*.4
      put('ball',petals,x+Math.cos(a)*.139*s,.32*s+.08*s*Math.sin(a),z-.09*s*Math.sin(a),.19*s,.16*s,.17*s)
    }
    put('ball',0xffb711,x,.35*s,z+.026*s,.17*s,.17*s,.17*s)
  }
  function mushroom(x,z,s) {
    put('trunk',0xffedc8,x,.17*s,z,.24*s,.39*s,.24*s)
    put('ball',0xff432b,x,.41*s,z,.68*s,.43*s,.68*s)
    for(let i=0;i<5;i++) {
      const a=i*Math.PI*.4
      put('ball',0xfff6da,x+.2*s*Math.cos(a),.577*s,z+.19*s*Math.sin(a),.103*s,.054*s,.108*s)
    }
  }
  function grass(x,z,s) {
    for(let i=-1;i<=1;i++) put('hill',pick(0x369e27,0x55b729,0xd5ee43),x+s*i*.083,s*.11,z+.09*rand(),s*.12,s*(.21+.23*rand()),s*.12,0,-.5*i)
  }
  for(const sign of [-1,1]) {
    for (let i=0; i<22; ++i) {
      const x=sign*(7.93+.12*rand()),z=-5.55+.515*i
      if (rand()>.48) bush(x,z,.55+rand()*.45)
      else put('bush',pick(0x899fa2,0xb2bfb9,0xe3d6b1),x,.04,z,.42+.5*rand(),.28+.35*rand(),.74,rand())
      grass(x-.28*sign,z,1.3)
      if(i%3===1) flower(x-.22*sign,z+.12,.6+rand()*.34)
    }
    tree(sign*7.77,-4.66,sign===1?1.31:1.16)
    tree(sign*6.35,-5.8,sign===1?.81:1.12)
    tree(sign*7.98,-2.82,sign===1?.83:.73)
    tree(sign*8.04,1.58,sign===1?.7:.57)
    mushroom(sign*7.86,3.99,1.1)
    mushroom(sign*7.67,4.37,.65)
    bush(sign*7.62,5.61,1.04)
    bush(sign*7.06,5.79,.72)
  }
  for(let j=0;j<23;j++) {
    const x=-6.8+j*.61
    bush(x,-5.83,.57+.57*rand())
    if(j%2===0) flower(x+.09,-5.52,.89)
  }
  for(let j=0;j<43;j++) {
    const x=-6.78+.32*j
    grass(x,5.81+.14*rand(),.81+rand()*.44)
    if (j%8===0 || j%8===1) flower(x,5.84,.63+rand()*.35)
    if (j%7===3) put('bush',0x92da36,x,.052,5.95,.47,.33,.39)
  }
  mushroom(-5.37,5.87,.87)
  mushroom(5.23,5.9,.73)
  const material = new T.MeshLambertMaterial()
  for(const [type, items] of batches) {
    const batch = new T.InstancedMesh(shapes[type],material,items.length)
    items.forEach(([matrix,color],i) => {
      batch.setMatrixAt(i,matrix)
      batch.setColorAt(i,new T.Color(color))
    })
    batch.castShadow = type !== 'cube'
    batch.receiveShadow = true
    scene.add(batch)
  }
}
