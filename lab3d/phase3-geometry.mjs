// Original illustrative primitives. No product-specific precision or disassembly geometry.
export function buildPhase3(T,m,quality,{group,mesh,ring,segments}){
 const cyl=(radius,length,part,color,x,y,z,parent=group)=>mesh(new T.CylinderGeometry(radius,radius,length,segments),part,color,x,y,z,parent);
 const tube=(outer,inner,depth,part,color,x,y,z)=>{const p=new T.Group();p.position.set(x,y,z);p.rotation.x=-Math.PI/2;group.add(p);return ring(outer,inner,depth,part,color,0,p);};
 const rod=(a,b,r,part,color)=>{const va=new T.Vector3(...a),vb=new T.Vector3(...b),d=vb.clone().sub(va),p=va.clone().add(vb).multiplyScalar(.5);if(d.length()<1e-8)return null;const o=mesh(new T.CylinderGeometry(r,r,d.length(),10),part,color,p.x,p.y,p.z);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;};
 if(m.id==='ballpoint'){
  const zr=m.exploded?-.8:0,zt=m.exploded?.1:0,zb=m.exploded?.85:0;
  const shell=mesh(new T.CylinderGeometry(.43,.43,1.5,segments,1,true,Math.PI/2,Math.PI),'reservoir',0x96b8c6,0,.80,zr);shell.material.side=T.DoubleSide;
  cyl(.29,1.30,'reservoir',0x357eac,0,.80,zr);
  tube(.47,.39,.22,'tip',0x8c9eaa,0,-.70,zt);tube(.40,.31,.18,'tip',0x8c9eaa,0,-.48,zt);
  const b=mesh(new T.SphereGeometry(m.radius,quality==='standard'?32:20,16),'ball',0xadb8be,0,m.ballY,zb);b.rotation.z=m.angle;
  mesh(new T.SphereGeometry(.055,12,8),'ball',0x2368a0,0,m.radius*.99,0,b);
  if(!m.exploded){mesh(new T.BoxGeometry(3.1,.07,1.55),null,0xfff8df,0,m.paperY-.04,0);if(m.trace)mesh(new T.BoxGeometry(.92,.012,.055),null,0x2368a0,-.46,m.paperY+.003,0);}
 }else if(m.id==='mechanical-pencil'){
  const z=i=>m.exploded?[-.9,-.3,.3,.9][i]:0;
  cyl(.36,.23,'knock',0xdba855,0,m.knockY,z(0));
  tube(.34,m.chuckBore,.25,'chuck',m.open?0x94b4cd:0x5799bd,0,m.chuckY,z(1));
  tube(.48,.36,.19,'ring',0xb0b9be,0,m.ringY,z(2));
  tube(.30,.12,.20,'retainer',0x8ba587,0,m.retainerY,z(3));
  const top=1.14,lead=cyl(m.leadRadius,top-m.leadBottom,null,0x475463,0,(top+m.leadBottom)/2,0);
 }else if(m.id==='zipper'){
  const ze=m.exploded?.6:0,zt=m.exploded?-.6:0,zs=m.exploded?1.15:0;
  for(const row of m.rows){for(const [point,color] of [[row.left,0x5799bd],[row.right,0xdba855]])mesh(new T.SphereGeometry(.095,12,8),'elements',color,point[0],point[1],ze);}
  for(const side of [-1,1])for(let i=1;i<m.rows.length;i++){const a=m.rows[i-1],b=m.rows[i];rod([side*(a.gap+.19),a.y+(side===1?.12:0),zt],[side*(b.gap+.19),b.y+(side===1?.12:0),zt],.09,'tape',0x6f9da1);}
  // A frame indicates slider position, not its actual internal shape.
  for(const side of [-1,1])mesh(new T.BoxGeometry(.09,.33,.16),'slider',0x7d8c95,side*.37,m.sliderY,zs+.17);
  mesh(new T.BoxGeometry(.78,.08,.16),'slider',0x7d8c95,0,m.sliderY-.15,zs+.17);
 }else if(m.id==='umbrella'){
  const shift=m.exploded?.65:0;
  cyl(.07,m.anchor[1]-m.shaftBottom,'shaft',0x81929e,-shift,(m.anchor[1]+m.shaftBottom)/2,0);
  const runner=cyl(.18,.18,'runner',0xdba855,-shift,m.runner[1],0);
  for(let i=0;i<m.count;i++){
   const theta=i*2*Math.PI/m.count,rot=([r,y],off)=>[r*Math.cos(theta)+off*Math.cos(theta),y,r*Math.sin(theta)+off*Math.sin(theta)];
   rod(rot(m.anchor,shift),rot(m.tip,shift),.038,'rib',0x5799bd);
   rod(rot(m.runner,m.exploded?.26:0),rot(m.joint,m.exploded?.26:0),.032,'stretcher',0xdba855);
  }
 }else return false;
 return true;
}
