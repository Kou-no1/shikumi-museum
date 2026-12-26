import {pen as p} from './knock-model.mjs';
// Reuse each mesh for the lifetime of the viewer. The spring scales only along x.
export function buildPen(T,_model,_quality,environment=null) {
  const root=new T.Group();
  const group=id=>{const g=new T.Group();g.name=id;root.add(g);return g;};
  const cover=group('shell'), rear=group('back'), button=group('button'),
    rotor=group('rotor'), refill=group('refill'), spring=group('spring');
  const gold=0xffb23e, copper=0xdb692c, silver=0xc5e5ed, dark=0x09273c, teal=0x128c99;
  function mesh(g,geo,color,shine=.24){
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,metalness:shine,roughness:.32,side:T.DoubleSide}));
    m.userData.partId=g.name;
    g.add(m);return m;
  }
  function metal(m,metalness,roughness,envMapIntensity){
    if(environment)Object.assign(m.material,{envMap:environment,metalness,roughness,envMapIntensity});
    return m;
  }
  function tube(g,left,right,r,color,end=r,arc=2*Math.PI){
    const m=mesh(g,new T.CylinderGeometry(end,r,right-left,48,1,arc<2*Math.PI,arc===Math.PI?Math.PI/2:0,arc),color);
    m.rotation.z=-Math.PI/2;m.position.x=(left+right)/2;return m;
  }
  function bar(g,x,y,z,w,h,d,color){
    const m=mesh(g,new T.BoxGeometry(w,h,d),color);m.position.set(x,y,z);return m;
  }
  // Cutaway half and full outside are alternative views of one casing.
  for(const [g,arc] of [[cover,Math.PI*2],[rear,Math.PI]]){
    const band=(a,b,r,c,end=r)=>tube(g,a,b,r,c,end,arc);
    band(-4.68,-4.5,.52,silver,.63);
    band(-4.5,-4.35,.635,gold);
    band(-4.35,.93,.63,g===rear?0x22425a:teal);
    band(.93,1.07,.64,gold);
    band(1.07,4.08,.64,g===rear?0x24405a:0x154767);
    band(4.08,4.18,.63,gold);
    band(4.18,p.nose,.615,silver,.158);
    if(g===cover){
      for(let i=0;i<13;i++)band(1.32+.2*i,1.39+.2*i,.657,0x236080);
      bar(g,-4.05,.72,0,.31,.32,.24,gold);
      bar(g,-2.85,.89,0,2.72,.115,.22,gold);
      tube(g,-1.75,-1.46,.13,gold,.065).position.y=.79;
    }
  }
  // Fixed seat and two guides, symbolically shown in the opened barrel.
  for(const sign of [-1,1]){
    bar(rear,p.seat+.045,sign*.403,0,.09,.405,.15,silver);
    bar(rear,-3.47,sign*.553,0,1.65,.095,.2,0x6fa4bd);
    bar(rear,-3.12,sign*.49,0,.16,.08,.2,gold);
  }
  tube(button,0,.12,.34,copper,.42);
  tube(button,.12,.86,.42,0xff793e);
  for(let i=0;i<3;i++)tube(button,.23+i*.115,.276+i*.115,.433,gold);
  tube(button,.86,2.38,.255,silver);
  tube(button,1.92,2.38,.36,0x3bc8b1);
  tube(rotor,0,1,.345,0xe26935);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    const m=bar(rotor,.47,Math.sin(a)*.39,Math.cos(a)*.39,.74,.164,.095,i===0?0xfff5d6:gold);
    m.rotation.x=-a;
  }
  tube(rotor,.87,1,.36,silver);
  tube(refill,0,.16,.235,dark);
  tube(refill,.16,4.0,.2,0x329dfa);
  tube(refill,4,4.12,.369,0x67e2d8);
  tube(refill,4.12,6.98,.13,0x7abedf);
  metal(tube(refill,6.98,7.39,.125,silver,.062),.62,.32,.70);
  tube(refill,7.39,7.45,.062,dark);
  const ball=metal(mesh(refill,new T.SphereGeometry(.054,16,10),silver),1,.34,.45);
  ball.position.x=p.tip-p.refill-.054;
  const helix=Array.from({length:193},(_,i)=>{
    const a=i*Math.PI/12;return new T.Vector3(i/192*(p.seat-p.collar-.09)+.045,.315*Math.cos(a),.315*Math.sin(a));
  });
  metal(mesh(spring,new T.TubeGeometry(new T.CatmullRomCurve3(helix),224,.047,9,false),gold,.34),.65,.34,.70);
  root.userData.pose=m=>{
    root.userData.separated=m.separated;
    root.userData.focus=({button:m.buttonX+.7,rotor:m.rotorX+.5,spring:2.9,refill:.8})[m.selected]||0;
    cover.visible=m.cover||m.separated;rear.visible=!cover.visible;
    cover.position.y=m.shellY;
    button.position.x=m.buttonX;rotor.position.x=m.rotorX;rotor.rotation.x=-m.turn;
    refill.position.x=m.refillX;
    spring.position.set(m.springStart,m.springY,0);
    spring.scale.x=m.length/(p.seat-p.collar);
    for(const g of root.children)for(const o of g.children)
      o.material.emissive.set(g.name===m.selected?0x464219:0);
  };
  return root;
}
export const profile={
  yaw:.18,pitch:.14,
  frame(camera,root,w,h,zoom,yaw,pitch){
    const halfWidth=Math.max(6.55,(root?.userData.separated?2.75:1.92)*w/h)/zoom;
    const halfHeight=halfWidth*h/w;
    Object.assign(camera,{left:-halfWidth,right:halfWidth,top:halfHeight,bottom:-halfHeight});
    camera.updateProjectionMatrix();
    // Tilt around the long axis, keeping both ends in view on narrow screens.
    camera.position.set(18*Math.sin(yaw),18*Math.cos(yaw)*Math.sin(pitch),18*Math.cos(yaw)*Math.cos(pitch));
    camera.up.set(0,Math.cos(pitch),-Math.sin(pitch));
    const focus=(root?.userData.focus||0)*Math.min(1,Math.max(0,(zoom-1)*2));
    camera.position.x+=focus;
    camera.lookAt(focus,0,0);
  }
};
