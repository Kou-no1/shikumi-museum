(()=>{'use strict';
const P=S58EXPANSIONPARTS,$=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const btn=(text,fn,cls='guide-entry guide-secondary')=>{const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;};
const link=(text,href)=>{const a=el('a',text,'guide-entry guide-secondary');a.href=href;return a;};
const access=S58ACCESS.mount({host:$('parts-access'),status:$('parts-speech-status')});
const params=new URLSearchParams(location.search),exhibits=P.exhibits(),all=P.list();
let exhibit=exhibits.some(x=>x.id===params.get('exhibit'))?params.get('exhibit'):'all',kind='all',seenFilter='all',session=P.fresh(),shown=false;
let selected=P.get(exhibit+'~'+params.get('element'))||P.search('',exhibit)[0]||all[0];
const say=s=>{$('parts-status').textContent=s;};
function saveAddress(){const u=new URL(location.href);u.search='';u.searchParams.set('exhibit',selected.exhibitId);u.searchParams.set('element',selected.elementId);try{history.replaceState(null,'',u);}catch{}}
function group(id,options,value,set){$(id).replaceChildren(...options.map(([k,label])=>{const b=btn(label,()=>{set(k);renderList();$(id).querySelector('[aria-pressed="true"]')?.focus();},'');b.dataset.value=k;b.setAttribute('aria-pressed',String(k===value));return b;}));}
function progress(){const c=P.counts(session);$('parts-progress').textContent=c.seen+' / '+c.total+' 要素を確認 · '+c.complete+' / 20 展示';$('parts-meter').value=c.seen;}
function select(r){access.stop();selected=r;shown=false;saveAddress();renderList();renderStage();$('parts-title').focus({preventScroll:true});$('parts-stage').scrollIntoView({block:'start',behavior:'instant'});}
function renderList(){
 group('parts-exhibits',[['all','全20展示'],...exhibits.map(e=>[e.id,e.no+' '+e.name])],exhibit,k=>exhibit=k);
 group('parts-kinds',[['all','全種類'],...Object.entries(P.kinds)],kind,k=>kind=k);
 group('parts-seen-filter',[['all','すべて'],['unseen','まだ確認していない'],['seen','確認済み']],seenFilter,k=>seenFilter=k);
 const rows=P.search($('parts-search').value,exhibit,kind).filter(r=>seenFilter==='all'||session.seen.includes(r.id)===(seenFilter==='seen'));
 $('parts-count').textContent=rows.length+' 件';
 $('parts-list').replaceChildren(...(rows.length?rows.map(r=>{const b=btn('',()=>select(r),'');b.dataset.id=r.id;b.setAttribute('aria-pressed',String(r.id===selected.id));b.append(el('small',r.exhibitNo+' '+r.exhibitName),el('strong',r.name),el('small',r.kindLabel+(session.seen.includes(r.id)?' · 確認済み':'')));return b;}):[el('p','見つかりませんでした。条件を変えて探してね。','parts-empty')]));
}
function renderStage(){
 const r=selected,box=$('parts-content');$('parts-exhibit').textContent=r.exhibitNo+' '+r.exhibitName+' / '+r.kindLabel;
 $('parts-title').textContent=r.name+'（試作）';
 const face=el('article',undefined,'cards-face'),note=el('div',undefined,'parts-annotation');
 note.append(el('p','説明のみ・位置未登録','parts-tag'),el('p','実物の形や内部位置は示しません。'+(r.kind==='person'?'人は機械の部品ではありません。':r.kind==='feature'?'これは部品そのものとは限らない学習要素です。':'')));
 face.append(el('p',r.reading,'cards-small'),note,el('p','何のためにあるのかな？ 自分の言葉で考えてみよう。'));
 const actions=el('div',undefined,'cards-actions');
 if(!shown){
  const b=btn('働きを見る',()=>{access.stop();shown=true;renderStage();$('parts-role').focus({preventScroll:true});},'guide-entry');b.id='parts-reveal';actions.append(b);
  actions.append(btn('名前を読む',()=>access.speak(r.exhibitName+'。'+r.name+'。どんな働き？')));
 }else{
  const role=el('p',r.role,'parts-role');role.id='parts-role';role.tabIndex=-1;face.append(role,el('p',r.detail));
  const seen=session.seen.includes(r.id),b=btn(seen?'確認済み':'確認した！',()=>{const next=P.discover(session,r.id);if(!next)return;session=next;progress();renderList();renderStage();$('parts-role').focus({preventScroll:true});say('今回の確認に追加しました。');},'guide-entry');b.id='parts-confirm';b.disabled=seen;actions.append(b);
  actions.append(btn('働きを読む',()=>access.speak(r.name+'。'+r.role+'。'+r.detail)));
  actions.append(btn('説明をとじる',()=>{access.stop();shown=false;renderStage();$('parts-reveal').focus({preventScroll:true});}));
 }
 face.append(actions);
 const nav=el('div',undefined,'cards-actions');nav.append(link('この展示の機能模型を見る →',r.model));face.append(nav);
 const d=el('details',undefined,'parts-details'),summary=el('summary','模型の範囲・安全・参照候補');d.append(summary,el('p',r.limit),el('p','安全：'+r.safety),el('p','出典は既存の展示台帳を引き継いだ参照候補です。個々の部品の科学審査や権利確認済みではありません。','cards-small'));
 const ul=el('ul',undefined,'parts-source');for(const s of r.sources){const li=el('li'),a=el('a',s.title);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);ul.append(li);}d.append(ul);
 box.replaceChildren(face,d);say(shown?'働きの説明を表示しました。':'説明はまだ表示していません。');
}
$('parts-search').addEventListener('input',renderList);
$('parts-clear').addEventListener('click',()=>{exhibit=kind=seenFilter='all';$('parts-search').value='';renderList();$('parts-search').focus();});
progress();renderList();renderStage();
})();
