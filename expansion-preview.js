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
 $('exp-limit').textContent=d.limit;$('exp-safety').textContent=d.safety;$('exp-parts').replaceChildren(...d.parts.map(p=>el('li',p)));
 $('exp-sources').replaceChildren(...d.sources.map(s=>{const li=el('li'),a=el('a',s.title);a.href=s.url;a.rel='noopener noreferrer';a.target='_blank';li.append(a);return li;}));
 say(state.stage===2?'説明を表示しました':state.stage===1?'観察結果を表示しました':state.prediction===null?'予想を選ぼう':'模型を開こう');
}
$('exp-observe').addEventListener('click',()=>step('observe'));$('exp-explain').addEventListener('click',()=>step('explain'));$('exp-reset').addEventListener('click',()=>{step('reset');$('exp-title').focus();});
render();if(requested&&!E.get(requested))say('試作が見つからないため、最初の展示を表示しました。');
})();
