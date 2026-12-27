(()=>{'use strict';
const T=S58EXPANSIONSTUDY,$=id=>document.getElementById(id),ex=T.exhibits(),params=new URLSearchParams(location.search);
const make=(tag,text,cls)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;};
let selected=ex.some(e=>e.id===params.get('exhibit'))?params.get('exhibit'):ex[0].id,mode=['learner','teacher','cards'].includes(params.get('mode'))?params.get('mode'):'learner';
function group(id,opts,value,set,disabled=false){$(id).replaceChildren(...opts.map(([key,label])=>{const b=make('button',label);b.type='button';b.dataset.value=key;b.setAttribute('aria-pressed',String(key===value));b.disabled=disabled;b.addEventListener('click',()=>{set(key);render();$(id).querySelector('[aria-pressed="true"]')?.focus();});return b;}));}
const p=(text,cls)=>make('p',text,cls),h=(text)=>make('h3',text),writing=()=>make('div',undefined,'ws-writing');
function heading(title,sub){const x=make('header',undefined,'ws-head');x.append(p('まなびたね / S58 V1.2 開発試作・未承認','ws-kicker'),make('h2',title),p(sub));return x;}
function note(text){return p(text,'ws-note');}
function worksheet(w){
 const page=make('article',undefined,'ws-page');page.dataset.mode=w.mode;
 page.append(heading(w.no+'　'+w.name,w.mode==='teacher'?'解答・指導ガイド（試作）':'児童用観察ワーク（試作）'),p('学習テーマ：'+w.concept));
 if(w.mode==='learner'){
  page.append(p('日付：　　　　　／　　　　　名前：　　　　　　　　　　　　'),h('1　予想する'),p(w.question));
  const options=make('ol');for(const c of w.choices)options.append(make('li','□ '+c));page.append(options,p('そう思った理由：'),writing(),h('2　模型の2条件を比べる'),p('条件：'+w.conditions.join(' ／ ')));
  const table=make('table'),tr=make('tr');tr.append(make('th','条件A：　　　　　　　'),make('th','条件B：　　　　　　　'));const row=make('tr');for(let i=0;i<2;i++){const td=make('td','見つけたこと');td.append(writing());row.append(td);}table.append(tr,row);page.append(table,h('3　構成要素の働き'),p(w.element.name+'（'+w.element.kind+'）は何をする？'),writing(),h('4　説明・振り返り'),p('予想と観察を比べ、理由や別の道具でも使えそうな考えを書こう。'),writing());
 }else{
  page.append(h('1　予想の答え'),p(w.question),p('正解：'+w.choices[w.key.correct],'ws-answer'),p(w.key.reason),h('2　条件ごとの観察例'));
  const table=make('table');for(const r of w.key.observations){const tr=make('tr');tr.append(make('th',r.condition),make('td',r.description));table.append(tr);}page.append(table,h('3　構成要素の働き'),p(w.element.name+'（'+w.element.kind+'）：'+w.key.elementRole,'ws-answer'),p(w.key.elementDetail),h('4　指導のポイント'),p('どこを見てそう考えた？ 条件を一つ変えるとどうなる？ 実物の分解・操作をせず、模型の範囲内で説明できればよい。'),h('参照候補'));
  const refs=make('ul',undefined,'ws-sources');for(const s of w.key.sources){const li=make('li'),a=make('a',s.title);a.href=s.url;li.append(a);refs.append(li);}page.append(refs,p('展示の参照候補。個別の科学・権利審査前。','ws-sources'));
 }
 page.append(note('安全：'+w.safety+'　模型の範囲：'+w.limit),note('実機の操作・修理・性能の説明ではありません。候補番号は正式な紙カード番号ではありません。'));return page;
}
function cardPages(){
 const all=T.cards(),pages=[];
 for(let i=0;i<all.length;i+=6){const page=make('article',undefined,'ws-page ws-card-page');page.dataset.mode='cards';page.append(heading('構成要素カード '+(i/6+1)+' / '+Math.ceil(all.length/6),'外周を切り、中央の点線で折って使う試作。画像・正式番号なし。'));
  for(const c of all.slice(i,i+6)){const card=make('div',undefined,'ws-fold');card.dataset.candidate=c.id;const a=make('div'),b=make('div');a.append(make('small','表｜'+c.exhibitName+' ／ '+c.kindLabel),make('strong',c.name),make('small',c.reading),p('どんな働き？'),make('small',c.id,'ws-id'));b.append(make('small','裏｜働き'),p(c.role,'ws-card-role'),make('small',c.detail),make('small','説明型・未承認'));card.append(a,b);page.append(card);}
  page.append(note('候補IDは製作用の識別子。正式な紙番号・公開QRではありません。実物の分解や操作をしません。'));pages.push(page);
 }return pages;
}
function render(){
 group('ws-exhibits',ex.map(e=>[e.id,e.no+' '+e.name]),selected,v=>selected=v,mode==='cards');group('ws-modes',[['learner','児童用'],['teacher','解答用'],['cards','カード全72枚']],mode,v=>mode=v);
 $('ws-status').textContent=mode==='cards'?'カード72枚・12面（試作）':T.sheet(selected,mode).name+' ／ '+(mode==='learner'?'児童用':'解答用')+' 1面（試作）';
 $('ws-output').replaceChildren(...(mode==='cards'?cardPages():[worksheet(T.sheet(selected,mode))]));
 const u=new URL(location.href);u.search='';if(mode!=='cards')u.searchParams.set('exhibit',selected);u.searchParams.set('mode',mode);try{history.replaceState(null,'',u);}catch{}
}
$('ws-print').addEventListener('click',()=>window.print());render();
})();
