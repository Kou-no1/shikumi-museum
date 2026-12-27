(()=>{'use strict';
const E=S58EXPANSION,$=id=>document.getElementById(id);
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
const button=(text,fn,pressed)=>{const b=el('button',text);b.type='button';b.setAttribute('aria-pressed',String(pressed));b.addEventListener('click',fn);return b;};
const say=s=>{$('exp-status').textContent=s;};
const query=new URLSearchParams(location.search),requested=query.get('exhibit');let state=E.fresh(requested)||E.fresh(E.list()[0].id);
function select(id){const n=E.fresh(id);if(!n)return;state=n;const u=new URL(location.href);u.searchParams.set('exhibit',id);history.replaceState(null,'',u);render();$('exp-title').focus();}
function step(action,value){const n=E.act(state,action,value);if(!n)return;state=n;render();if(action==='condition')$('exp-conditions').querySelector('[aria-pressed="true"]')?.focus();if(action==='predict')$('exp-predict').querySelector('[aria-pressed="true"]')?.focus();if(action==='observe')$('exp-explain').focus();if(action==='explain')$('exp-result').focus();}
function draw(m,id){
 const c=$('exp-canvas'),x=c.getContext('2d');if(!x)return;x.clearRect(0,0,720,380);x.lineCap='round';x.lineJoin='round';
 const line=(a,b,d,e,color='#25485f',w=4,dash=[])=>{x.beginPath();x.setLineDash(dash);x.strokeStyle=color;x.lineWidth=w;x.moveTo(a,b);x.lineTo(d,e);x.stroke();x.setLineDash([]);};
 const circle=(a,b,r,fill,stroke='#25485f',w=3)=>{x.beginPath();x.arc(a,b,r,0,Math.PI*2);if(fill){x.fillStyle=fill;x.fill();}x.lineWidth=w;x.strokeStyle=stroke;x.stroke();};
 const text=(s,a,b,color='#172435',size=22)=>{x.font='600 '+size+'px sans-serif';x.fillStyle=color;x.fillText(s,a,b);};
 const arrow=(a,b,d,e,col='#a04425',dash=[])=>{line(a,b,d,e,col,4,dash);const t=Math.atan2(e-b,d-a);line(d,e,d-14*Math.cos(t-.45),e-14*Math.sin(t-.45),col,4);line(d,e,d-14*Math.cos(t+.45),e-14*Math.sin(t+.45),col,4);};
 text('機能模式図（実寸ではありません）',22,32,'#405d71',18);
 if(id==='hole-punch'){
  const a=100,o=a+120,i=a+120*m.inputArm;line(a,165,i,165,'#25485f',12);circle(a,165,11,'#e3ae55');line(a,176,a-30,220);line(a-30,220,a+30,220);line(a+30,220,a,176);arrow(i,82,i,148);arrow(o,182,o,260);text('入力 1',i-48,72);text('出力 '+m.forceRatio,o-38,295);text('支点',66,254);line(a,325,o,325,'#637b8c',2);line(a,345,i,345,'#637b8c',2);text('距離 1',a+20,318,'#405d71',17);text('距離 '+m.inputArm,a+130,366,'#405d71',17);
 }else if(id==='compass'){
  const cx=360,cy=204,r=m.radius*35;circle(cx,cy,r,null,'#42627b',5);circle(cx,cy,5,'#172435');line(cx,cy,cx+r,cy,'#a04425',5);line(cx,cy,cx,cy-r,'#7c5c21',3,[8,6]);circle(cx+r,cy,6,'#a04425');text('中心',cx-55,cy+30);text('半径 '+m.radius,cx+12,cy-14);text('直径 '+m.diameter,30,348);
 }else if(id==='vacuum-flask'){
  x.fillStyle='#dde5eb';x.fillRect(175,85,370,245);x.strokeStyle='#25485f';x.lineWidth=4;x.strokeRect(175,85,370,245);x.fillStyle='#fff';x.fillRect(210,108,300,198);x.fillStyle='#f2c990';x.fillRect(265,125,190,165);x.strokeRect(265,125,190,165);text('内びん',315,220);text('外びん',174,354);text('すき間',205,105,'#405d71',18);
  arrow(425,185,570,185,'#aa452e',m.gas?[]:[6,7]);text(m.gas?'気体の経路':'気体の経路：抑制',24,60,'#aa452e',18);
  arrow(415,247,570,247,'#6e4e9c',m.radiation?[]:[5,7]);text(m.radiation?'放射：残る':'放射：抑制',490,280,'#6e4e9c',18);
  line(290,125,290,84,'#516c7f',6);arrow(290,105,290,50,'#516c7f');text('口・固体の経路',314,65,'#405d71',17);
 }else if(id==='tape-cutter'){
  const a=m.startsSliding?300:230;
  line(70,286,650,286,'#637b8c',4);x.fillStyle='#c7d9e6';x.fillRect(a,175,235,100);x.strokeStyle='#25485f';x.lineWidth=3;x.strokeRect(a,175,235,100);circle(a+80,174,44,'#fff');circle(a+80,174,16,'#d9e4eb');x.fillStyle='#8b9da8';x.fillRect(a+25,275,185,10);
  arrow(a+235,230,a+300,230);text('水平力 3 N',a+160,205,'#a04425',20);
  arrow(a+80,309,a+80-20*Math.min(m.pull,m.limit),309,'#25485f');text('静止摩擦の上限 '+m.limit+' N',70,343,'#25485f',20);text(m.startsSliding?'滑り出す':'静止を保つ',300,105,'#172435',30);
 }else if(id==='ruler'){
  const x0=90,y=225,scale=54;
  x.fillStyle='#fff0cc';x.fillRect(x0-10,y,560,85);x.strokeStyle='#25485f';x.strokeRect(x0-10,y,560,85);
  for(let n=0;n<=10;n++){line(x0+n*scale,y,x0+n*scale,y+30,'#25485f',2);text(String(n),x0+n*scale-8,y+55,'#25485f',20);}
  const a=x0+m.start*scale,b=x0+m.end*scale;x.fillStyle='#6c9eaf';x.fillRect(a,135,b-a,55);line(a,190,a,y,'#637b8c',2,[5,5]);line(b,190,b,y,'#637b8c',2,[5,5]);text('同じ棒',a+55,125);text(m.end+' − '+m.start+' = '+m.length+' cm',210,355,'#172435',24);
 }else if(id==='paper-clip'){
  const base=200,tip=base+45*m.displacement;
  text('等価ばねで考える',45,85,'#172435',25);line(85,120,85,285,'#637b8c',5);line(85,200,110,200);
  x.beginPath();x.strokeStyle='#25485f';x.lineWidth=5;x.moveTo(110,200);for(let i=1;i<=12;i++)x.lineTo(110+(tip-110)*i/13,200+(i%2?30:-30));x.lineTo(tip,200);x.stroke();circle(tip,200,12,'#e3ae55');
  if(m.force)arrow(tip,260,tip-20*m.force,260,'#a04425');
  text('変形 '+m.displacement,360,165);text('復元力 '+m.force,360,220);text('針金の形ではなく、弾性の働きだけを表す',45,350,'#405d71',19);
 }else if(id==='correction-tape'){
  const a=200,b=520,y=175,rs=32*m.supplyRadius,rt=32*m.takeRadius;
  circle(a,y,rs,'#e2c690');circle(b,y,rt,'#b9d4e0');
  line(a,y,a+Math.cos(-m.supplyAngle)*rs,y+Math.sin(-m.supplyAngle)*rs,'#a04425',5);
  line(b,y,b+Math.cos(-m.takeAngle)*rt,y+Math.sin(-m.takeAngle)*rt,'#a04425',5);
  line(a,y+rs,a,296,'#637b8c',3);line(a,296,b,296,'#637b8c',3);line(b,296,b,y+rt,'#637b8c',3);arrow(320,296,405,296);
  text('供給',a-27,67);text('巻取',b-27,67);text('半径 '+m.supplyRadius,a-45,280,'#25485f',18);text('半径 '+m.takeRadius,b-45,280,'#25485f',18);text('同じ移動長：'+m.length,245,342);text('回転角 '+m.supplyAngle+' rad',75,372,'#405d71',18);text('回転角 '+m.takeAngle+' rad',425,372,'#405d71',18);
 }else if(id==='clock'){
  const rect=(a,b,w,h,fill)=>{x.fillStyle=fill;x.fillRect(a,b,w,h);x.strokeStyle='#25485f';x.lineWidth=3;x.strokeRect(a,b,w,h);};
  rect(35,105,180,120,'#e9d5a8');rect(270,105,180,120,'#d4e3eb');rect(505,105,180,120,'#d4e3eb');
  text('水晶の振動',58,140);text('32768 Hz',64,190);text('2分周 × '+m.divisions,282,145);text('÷ '+(2**m.divisions),300,191);text('出力信号',542,145);text(m.outputHz+' Hz',560,191);
  arrow(218,165,266,165);arrow(453,165,501,165);
  line(70,315,650,315,'#637b8c',2);for(let i=0;i<m.outputHz;i++){const a=80+i*550/m.outputHz;line(a,315,a,267,'#a04425',5);circle(a,266,5,'#a04425');}
  text('1秒間の合図：'+m.outputHz+'回',180,358);
 }else if(id==='door-knob'){
  text('入力：回転',72,105);circle(160,190,67,'#d4e3eb');line(160,190,160+Math.cos(m.operated?.5:-.7)*55,190+Math.sin(m.operated?.5:-.7)*55,'#a04425',9);
  arrow(240,190,306,190);x.fillStyle='#eee5cb';x.fillRect(310,145,116,90);x.strokeStyle='#25485f';x.strokeRect(310,145,116,90);text('変換',345,196);
  arrow(430,190,480,190);text('出力：直線移動',475,105,'#172435',20);
  x.strokeStyle='#637b8c';x.lineWidth=3;x.strokeRect(485,145,176,90);const bx=m.retracted?492:550;x.fillStyle='#78a4ba';x.fillRect(bx,167,95,44);x.strokeStyle='#25485f';x.strokeRect(bx,167,95,44);
  text(m.retracted?'移動した状態':'通常位置',490,272,'#172435',22);text('機構の詳細・施錠機構は省略',150,345,'#405d71',20);
 }else if(id==='faucet'){
  text('固定側の穴',72,82);text('可動側の穴',435,82);
  const pane=(a,b)=>{x.fillStyle='#d6dfe6';x.fillRect(a,b,220,120);x.strokeStyle='#25485f';x.lineWidth=3;x.strokeRect(a,b,220,120);};
  pane(55,96);pane(435,96);x.fillStyle='#fff';x.fillRect(75,120,96,70);x.fillRect(455+48*m.offset,120,96,70);
  const start=260,end=260+96;line(180,223,340,259,'#637b8c',2,[5,6]);line(545,223,380,259,'#637b8c',2,[5,6]);
  x.fillStyle='#d6dfe6';x.fillRect(240,255,240,82);x.strokeStyle='#25485f';x.strokeRect(240,255,240,82);
  x.fillStyle='#fff';x.fillRect(start,265,96,60);x.fillStyle='#d6dfe6';x.fillRect(start,265,48*m.offset,60);x.strokeStyle='#25485f';x.setLineDash([5,5]);x.strokeRect(start,265,96,60);x.strokeRect(start+48*m.offset,265,96,60);x.setLineDash([]);
  if(m.overlap){x.fillStyle='#4b9bc2';x.fillRect(start+48*m.offset,265,48*m.overlap,60);}
  text('重なる面積 '+m.overlap,245,366,'#172435',22);
 }else if(id==='toilet-tank'){
  const top=90,bottom=320,left=155,w=425,water=bottom-65*m.level;
  x.fillStyle='#e5f1f6';x.fillRect(left,water,w,bottom-water);line(left,top,left,bottom);line(left,bottom,left+w,bottom);line(left+w,bottom,left+w,top);
  line(left,water,left+w,water,'#277da9',4);line(left,125,left+w,125,'#637b8c',2,[6,5]);text('設定水位',440,117,'#405d71',18);
  circle(440,water-5,22,'#e3ae55');text('浮き',474,water+4);line(120,72,120,142,'#25485f',10);line(120,142,215,142,'#25485f',10);
  x.fillStyle=m.inletOpen?'#78b8d4':'#c2cbd1';x.fillRect(202,124,50,36);x.strokeStyle='#25485f';x.strokeRect(202,124,50,36);
  if(m.inletOpen)arrow(227,165,227,Math.min(water-5,water),'#277da9');
  text(m.inletOpen?'給水中':'給水停止',28,55,'#172435',24);text('水位 '+m.level+' / '+m.target,260,355,'#172435',22);
 }else if(id==='can-opener'){
  const cx=300,cy=198,r=120,a=-Math.PI/2;
  circle(cx,cy,r,'#e4ebef','#637b8c',4);x.beginPath();x.arc(cx,cy,r,a,a+m.angle);x.strokeStyle='#a04425';x.lineWidth=9;x.stroke();
  circle(cx,cy,5,'#25485f');line(cx,cy,cx+r,cy,'#637b8c',2,[5,5]);circle(cx+Math.cos(a+m.angle)*r,cy+Math.sin(a+m.angle)*r,7,'#a04425');
  text('半径 '+m.radius,cx+20,cy-12,'#25485f',20);text(m.turns+'周',470,132,'#172435',27);text('距離 約'+m.distance.toFixed(2),470,182,'#172435',21);text('円周に沿った移動',180,350);text('切断部の形・操作は省略',445,250,'#405d71',17);
 }else if(id==='elevator'){
  text('重さの比較（動かさない模型）',36,76,'#172435',24);
  const bars=[{a:125,n:m.car,label:'かご側',color:'#6f9eb5'},{a:435,n:m.counter,label:'おもり側',color:'#e5b960'}];
  line(80,290,640,290,'#637b8c',3);
  for(const b of bars){x.fillStyle=b.color;x.fillRect(b.a,290-42*b.n,155,42*b.n);x.strokeStyle='#25485f';x.lineWidth=3;x.strokeRect(b.a,290-42*b.n,155,42*b.n);text(String(b.n),b.a+65,280-42*b.n,'#172435',26);text(b.label,b.a+28,326);}
  text('重さの差 '+m.difference,290,368,'#172435',22);
 }else if(id==='escalator'){
  const cx=360,cy=204,r=118;circle(cx,cy,r,null,'#637b8c',6);
  for(let j=0;j<m.count;j++){const a=-Math.PI/2+2*Math.PI*j/m.count+m.angle,px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r;circle(px,py,19,j===0?'#e5b960':'#c7d9e6');if(j===0)text('★',px-11,py+8,'#704d15',21);}
  text('輪の経路',cx-48,cy+8);text('注目する印の位置 '+m.position,23,68,'#172435',22);text('実物の踏段・戻り機構は省略',205,369,'#405d71',18);
 }else if(id==='rail-crossing'){
  // No depiction of equipment geometry, sequence or timing. Signs only.
  const panel=(a,b,w,h,color)=>{x.fillStyle=color;x.fillRect(a,b,w,h);x.strokeStyle='#25485f';x.lineWidth=3;x.strokeRect(a,b,w,h);};
  panel(65,87,590,120,'#e9eff3');text('踏切の表示',93,128,'#405d71',20);text(m.label,93,177,'#172435',27);
  panel(65,234,590,94,m.enterForbidden?'#fae3dc':'#fff0cc');
  text(m.enterForbidden?'止まる・入らない':'止まる・安全を確かめる',94,291,'#172435',30);
  text('実設備の状態・時間を予測するものではない',90,365,'#405d71',17);
 }else if(id==='traffic-signal'){
  const a=180,b=110;circle(a,b,38,m.label==='赤'?'#b94238':'#e0e7eb');circle(a,b+115,38,m.label!=='赤'?'#398567':'#e0e7eb');
  text('赤',240,b+8,'#172435',26);text(m.label==='青点滅'?'青点滅（静止表示）':'青',240,b+123,'#172435',26);
  text(m.label,460,110,'#172435',32);text(m.mayStart?'安全確認':'渡り始めない',420,195,'#172435',25);
  text('色だけでなく文字でも確認',115,345,'#405d71',22);
 }else if(id==='sewing-machine'){
  const upper='#28658e',lower='#ab582a',quiet='#a7b6c0';
  x.fillStyle='#f5dfae';x.fillRect(72,145,576,46);x.fillStyle='#e6c991';x.fillRect(72,193,576,46);x.strokeStyle='#637b8c';x.lineWidth=2;x.strokeRect(72,145,576,94);
  text('布（2枚の概念）',84,130,'#405d71',19);
  // A symbolic interlocking-thread diagram, not actual needle/hook geometry.
  for(let j=0;j<3;j++){const a=156+j*200;
   x.beginPath();x.moveTo(a-60,111);x.lineTo(a-12,111);x.bezierCurveTo(a+24,111,a+38,158,a+6,188);x.bezierCurveTo(a-23,209,a-18,163,a+26,155);x.lineTo(a+83,111);x.strokeStyle=m.focus==='lower'?quiet:upper;x.lineWidth=6;x.stroke();
   x.beginPath();x.moveTo(a-60,269);x.lineTo(a-12,269);x.bezierCurveTo(a+32,269,a+40,221,a+7,193);x.bezierCurveTo(a-20,172,a-21,222,a+27,230);x.lineTo(a+83,269);x.strokeStyle=m.focus==='upper'?quiet:lower;x.lineWidth=6;x.stroke();
  }
  text('上糸',31,83,upper,23);text('下糸',31,298,lower,23);text('糸の関係を表す概念図・機構と運動は省略',110,358,'#405d71',19);
 }else if(id==='crane'){
  text('力と移動距離の比較（理想模型）',36,72,'#172435',24);
  const bars=[{a:105,n:m.force/12,label:'入力の力',value:m.force+' N',color:'#6f9eb5'},{a:430,n:m.distance/4,label:'入力の距離',value:m.distance+' m',color:'#e5b960'}];
  line(70,290,650,290,'#637b8c',3);
  for(const b of bars){const h=160*b.n;x.fillStyle=b.color;x.fillRect(b.a,290-h,175,h);x.strokeStyle='#25485f';x.lineWidth=3;x.strokeRect(b.a,290-h,175,h);text(b.value,b.a+38,278-h,'#172435',25);text(b.label,b.a+16,325);}
  text('仕事：'+m.work+' J（一定）',244,368,'#172435',22);text('支える部分：'+m.support+' 本',470,105,'#405d71',19);
 }else if(id==='paper-folder'){
  const start=90,y=130,scale=90,fold=start+m.left*scale;
  x.fillStyle='#d2e6ee';x.fillRect(start,y,m.left*scale,95);x.fillStyle='#f2dca4';x.fillRect(fold,y,m.right*scale,95);x.strokeStyle='#25485f';x.lineWidth=3;x.strokeRect(start,y,m.length*scale,95);line(fold,y-28,fold,y+110,'#a04425',4,[8,5]);
  text('折り目',fold-34,91,'#a04425',23);text(String(m.left),start+m.left*scale/2-8,y+55,'#172435',32);text(String(m.right),fold+m.right*scale/2-8,y+55,'#172435',32);
  line(start,252,fold,252,'#28658e',3);line(fold,252,start+m.length*scale,252,'#9d7126',3);text('全体 '+m.length,304,307,'#172435',25);text(m.equal?'同じ長さに分かれる':'異なる長さに分かれる',215,355,'#405d71',22);
 }else{
  const cx=350,cy=205,k=1.25;circle(cx,cy,(m.outerR+12)*k,'#d7e1e8');circle(cx,cy,m.outerR*k,'#f4f8fa');circle(cx,cy,m.innerR*k,'#c7d9e6');circle(cx,cy,45,null,'#25485f',4);line(cx,cy,cx+Math.cos(m.innerAngle)*65,cy+Math.sin(m.innerAngle)*65,'#a04425',6);
  for(let j=0;j<8;j++){const a=j*Math.PI/4+m.orbit,px=cx+Math.cos(a)*m.R*k,py=cy+Math.sin(a)*m.R*k;circle(px,py,m.r*k,'#e4b45e');line(px,py,px+Math.cos(m.spin)*13,py+Math.sin(m.spin)*13,'#63461c',3);}
  text('外輪（固定）',24,80);line(164,82,232,102,'#637b8c',2);text('内輪',545,108);line(540,110,427,146,'#637b8c',2);text('玉',560,270);line(549,260,473,245,'#637b8c',2);text('保持器は間隔を保つ（形は省略）',25,365,'#405d71',17);
 }
}
function render(){
 const v=E.view(state),d=v.item;
 $('exp-select').replaceChildren(...E.list().map(o=>button(o.name,()=>select(o.id),o.id===state.id)));
 $('exp-title').textContent=d.no+'　'+d.name+'（試作）';$('exp-concept').textContent=d.concept;
 $('exp-conditions').replaceChildren(...d.conditions.map((s,i)=>button(s,()=>step('condition',i),i===state.condition)));
 $('exp-question').textContent=d.question;
 $('exp-predict').replaceChildren(...d.choices.map((s,i)=>{const b=button(s,()=>step('predict',i),i===state.prediction);b.disabled=state.stage!==0;return b;}));
 $('exp-observe').disabled=state.prediction===null||state.stage!==0;
 $('exp-model').hidden=!v.observation;$('exp-explain').hidden=state.stage!==1;$('exp-result').hidden=!v.explanation;
 $('exp-model-text').textContent=v.observation?.description||'';
 if(v.observation){$('exp-canvas').setAttribute('aria-label',d.name+'の機能模式図。'+v.observation.description);draw(v.observation,state.id);}
 $('exp-answer').textContent=v.explanation?'答え：'+d.choices[v.explanation.correct]+(v.explanation.matched?'（予想と一致）':'（予想と比較しよう）'):'';
 $('exp-reason').textContent=v.explanation?.reason||'';
 $('exp-part-link').href='expansion-parts.html?exhibit='+d.id;$('exp-limit').textContent=d.limit;$('exp-safety').textContent=d.safety;$('exp-parts').replaceChildren(...d.parts.map(p=>el('li',p)));
 $('exp-sources').replaceChildren(...d.sources.map(s=>{const li=el('li'),a=el('a',s.title);a.href=s.url;a.rel='noopener noreferrer';a.target='_blank';li.append(a);return li;}));
 say(state.stage===2?'説明を表示しました':state.stage===1?'観察結果を表示しました':state.prediction===null?'予想を選ぼう':'模型を開こう');
}
$('exp-observe').addEventListener('click',()=>step('observe'));$('exp-explain').addEventListener('click',()=>step('explain'));$('exp-reset').addEventListener('click',()=>{step('reset');$('exp-title').focus();});
render();if(requested&&!E.get(requested))say('試作が見つからないため、最初の展示を表示しました。');
})();
