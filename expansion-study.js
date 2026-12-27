(()=>{'use strict';
const T=S58EXPANSIONSTUDY,$=id=>document.getElementById(id),ex=T.exhibits();
const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;};
const b=(label,fn,id,cls='guide-entry')=>{const x=el('button',label,cls);x.type='button';if(id)x.id=id;x.addEventListener('click',fn);return x;};
const link=(label,href)=>{const a=el('a',label,'guide-entry guide-secondary');a.href=href;return a;};
const access=S58ACCESS.mount({host:$('study-access'),status:$('study-speech')});
const params=new URLSearchParams(location.search);
let mode=params.get('mode')==='quiz'?'quiz':'cards',exhibit=ex.some(e=>e.id===params.get('exhibit'))?params.get('exhibit'):'all',count=5,state=null;
function group(id,opts,value,set){$(id).replaceChildren(...opts.map(([k,label])=>{const x=b(label,()=>{set(k);config();$(id).querySelector('[aria-pressed="true"]')?.focus();},null,'');x.dataset.value=String(k);x.setAttribute('aria-pressed',String(k===value));return x;}));}
function config(){group('study-modes',[['cards','構成要素カード'],['quiz','展示クイズ']],mode,v=>mode=v);group('study-exhibits',[['all','全20展示'],...ex.map(x=>[x.id,x.no+' '+x.name])],exhibit,v=>exhibit=v);group('study-counts',[[5,'5問'],[10,'10問'],['all','すべて']],count,v=>count=v);const n=T.pool(mode,exhibit).length;$('study-count-note').textContent=(count==='all'?n:Math.min(n,count))+' 問を練習します。';}
function change(action,value){const n=T.act(state,action,value);if(!n)return;access.stop();state=n;render();(state.revealed?$('study-answer'):$('study-title'))?.focus({preventScroll:true});}
function end(){access.stop();state=null;$('study-board').hidden=true;$('study-config').hidden=false;$('study-start').focus();}
function render(){
 const v=T.view(state),body=$('study-body'),actions=$('study-actions');body.replaceChildren();actions.replaceChildren();$('study-feedback').textContent='';
 $('study-progress').textContent=v.done?'練習終了':v.index+' / '+v.total;
 const h=el('h2',v.done?'今回の振り返り':v.name,'');h.id='study-title';h.tabIndex=-1;body.append(h);
 if(v.done){body.append(el('p',(v.mode==='cards'?'説明できたと振り返った：':'正答：')+v.ok+' / '+v.total+'、もう一度：'+v.retry+'。'));if(v.retry)actions.append(b('もう一度の問題だけ練習',()=>change('retry'),'study-retry'));actions.append(b('練習設定へ戻る',end,'study-end','guide-entry guide-secondary'));return;}
 body.append(el('p',v.mode==='cards'?v.exhibit+' ／ '+v.kind:v.exhibit,'cards-small'));
 if(v.mode==='cards')body.append(el('p',v.reading,'cards-small'));
 body.append(el('p',v.prompt,'study-prompt'));
 if(v.mode==='quiz'){
  const choices=el('div',undefined,'study-choice');for(const o of v.choices){const x=b(o.text,()=>change('answer',o.index),null,'');x.dataset.option=String(o.index);x.disabled=v.revealed;x.setAttribute('aria-pressed',String(v.selected===o.index));choices.append(x);}body.append(choices);
 }else if(!v.revealed){actions.append(b('答えをめくる',()=>change('reveal'),'study-reveal'));}
 actions.append(b('問題を読む',()=>access.speak(v.exhibit+'。'+(v.mode==='cards'?v.name+'。':'')+v.prompt+(v.mode==='quiz'?'。'+v.choices.map(o=>o.text).join('。'):'')),'study-read','guide-entry guide-secondary'));
 if(v.revealed){const box=el('div',undefined,'study-answer');box.id='study-answer';box.tabIndex=-1;box.append(el('strong',v.answer),el('p',v.detail));body.append(box);if(v.mode==='quiz')$('study-feedback').textContent=v.selected===v.correct?'正解。理由を確かめよう。':'予想と答えを比べよう。';
 actions.append(b('答えを読む',()=>access.speak(v.answer+'。'+v.detail),null,'guide-entry guide-secondary'));
 if(v.mode==='cards'){actions.append(b('説明できた',()=>change('next',true),'study-knew'),b('もう一度',()=>change('next',false),'study-again','guide-entry guide-secondary'));if(v.link)actions.append(link('要素の詳細',v.link));}
 else actions.append(b('次の問題 →',()=>change('next'),'study-next'));
 if(v.model)actions.append(link('機能模型へ',v.model));
 }
 actions.append(b('練習を終了',end,'study-end','guide-entry guide-secondary'));
}
$('study-start').addEventListener('click',()=>{state=T.create(mode,exhibit,count,Math.floor(Math.random()*0x100000000));if(!state)return;$('study-config').hidden=true;$('study-board').hidden=false;render();$('study-title').focus();});
config();
})();
