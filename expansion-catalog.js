(()=>{'use strict';
const C=S58EXPANSIONCATALOG,$=id=>document.getElementById(id);
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const access=S58ACCESS.mount({host:$('catalog-access'),status:$('catalog-speech-status')});
const params=new URLSearchParams(location.search);
let status=['all','published','prototype'].includes(params.get('status'))?params.get('status'):'all';
let shelf=Object.hasOwn(C.shelves,params.get('shelf'))?params.get('shelf'):'all';
let theme=Object.hasOwn(C.themes,params.get('theme'))?params.get('theme'):'all';
$('catalog-search').value='';
function group(id,options,current,select){$(id).replaceChildren(...options.map(([k,label])=>{const b=make('button',label);b.type='button';b.dataset.value=k;b.setAttribute('aria-pressed',String(k===current));b.addEventListener('click',()=>{select(k);render();$(id).querySelector('[aria-pressed="true"]')?.focus();});return b;}));}
function remember(){
 const u=new URL(location.href);u.searchParams.delete('q');for(const [k,v] of [['status',status],['shelf',shelf],['theme',theme]]){if(!v||v==='all')u.searchParams.delete(k);else u.searchParams.set(k,v);}
 // Only fixed filter IDs in the local page address; never persist arbitrary search text.
 try{history.replaceState(null,'',u);}catch{}
}
function card(r){
 const a=make('article',undefined,'catalog-card');a.dataset.exhibit=r.id;a.dataset.status=r.status;
 const no=String(r.no).padStart(2,'0'),tag=make('span',r.status==='published'?'既存・公開済み':'試作・未承認','catalog-tag');
 let art;
 if(r.image){art=make('img',undefined,'catalog-art');art.src=r.image;art.alt=r.name+'の外観イラスト';art.width=160;art.height=120;art.loading='lazy';art.addEventListener('error',()=>art.replaceWith(placeholder(no,'外観画像を表示できません')),{once:true});}
 else art=placeholder(no,'外観原画は審査前・未登録');
 const title=make('h3',no+'　'+r.name),p=make('p',r.concept),meta=make('p',C.shelves[r.shelf]+' ／ '+r.themes.map(t=>C.themes[t]).join('・'),'catalog-themes');
 const link=make('a',r.status==='published'?'既存模型を開く →':'開発中の模型を見る →','guide-entry guide-secondary');link.href=r.link;
 link.setAttribute('aria-label',r.name+' '+(r.status==='published'?'既存模型を開く':'開発中の模型を見る'));
 a.append(tag,art,title,meta,p,link);return a;
}
function placeholder(no,caption){const p=make('div',undefined,'catalog-placeholder');p.append(make('strong',no),make('span',caption));return p;}
function render(){
 access.stop();
 group('catalog-status',[['all','すべて'],['published','既存30'],['prototype','試作20']],status,v=>status=v);
 group('catalog-shelves',[['all','すべて'],...Object.entries(C.shelves)],shelf,v=>shelf=v);
 group('catalog-themes',[['all','すべて'],...Object.entries(C.themes)],theme,v=>theme=v);
 const results=C.search($('catalog-search').value,status,shelf,theme),n=results.filter(x=>x.status==='published').length;
 $('catalog-count').textContent=results.length+' 件（既存 '+n+'・試作 '+(results.length-n)+'）';
 $('catalog-results').replaceChildren(...(results.length?results.map(card):[make('p','見つかりませんでした。別の名前や番号を試すか、条件をクリアしてください。','catalog-empty')]));
 remember();
}
$('catalog-search').addEventListener('input',render);
$('catalog-clear').addEventListener('click',()=>{status=shelf=theme='all';$('catalog-search').value='';render();$('catalog-search').focus();});
$('catalog-read').addEventListener('click',()=>access.speak($('catalog-count').textContent));
render();
})();
