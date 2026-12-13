(function(g){'use strict';
// Experimental functional models only. Not a catalog registration, artwork, or repair instructions.
const items=[
 {id:'hole-punch',name:'穴あけパンチ',no:33,concept:'てこで力を伝える',parts:['支点','押す部分（力点）','紙を押し抜く部分（作用点）'],conditions:['近く（2倍の距離）','中ほど（3倍の距離）','遠く（4倍の距離）'],initial:0,question:'同じ大きさの力で押すとき、支点から力点を遠くすると作用点に働く理想の力は？',choices:['小さくなる','変わらない','大きくなる'],correct:2,reason:'支点から作用点までの距離を一定にした理想てこでは、力点までの垂直距離が長いほど同じ入力の力から大きな出力の力を得られる。',limit:'小さな角度で、棒に垂直な力を加える理想てこ。摩擦、ばね、紙の破断、実物の寸法を扱わない。',safety:'実物の刃に触れず、穴あけや分解は行わない。',sources:[{"title":"ＦＵＪＩなごや科学館：てこ","url":"https://www.ncsm.city.nagoya.jp/cgi-bin/visit/exhibition_guide/exhibit.cgi?id=S309&key=%E3%81%95&keyword=%E4%BD%9C%E7%94%A8%E7%82%B9"}]},
 {id:'compass',name:'コンパス',no:34,concept:'中心と半径',parts:['中心を決める点','円を描く点','一定の開き幅'],conditions:['半径2','半径3','半径4'],initial:1,question:'中心を動かさず、開き幅を変えないで1周すると、中心から描いた線までの距離は？',choices:['場所によって違う','どこでも同じ','1周すると0になる'],correct:1,reason:'中心から描く点までの距離が半径である。中心と半径を一定にして回すと、すべての点が中心から同じ距離の円になる。',limit:'平面上の数学モデル。単位は模型上の任意単位で、実物のコンパスの形や測定精度は示さない。',safety:'実物の針を使った操作や分解は行わない。',sources:[{"title":"OpenStax：Distance and Midpoint Formulas; Circles","url":"https://openstax.org/books/intermediate-algebra/pages/11-1-distance-and-midpoint-formulas-circles"}]},
 {id:'vacuum-flask',name:'魔法瓶',no:41,concept:'熱の移動を抑える',parts:['内びん','外びん','真空のすき間','口・ふた'],conditions:['空気のすき間','真空のすき間','真空＋低放射率の面'],initial:0,question:'内びんと外びんの間の空気を減らして真空に近づけると、空気による熱伝導と対流は？',choices:['抑えられる','強くなる','熱の移動はすべて0になる'],correct:0,reason:'真空に近づけると、気体を介する伝導と対流が抑えられる。ただし放射は真空中でも伝わり、口や固体を介した熱伝導も残る。低放射率の面は放射による移動を抑える。',limit:'定性的な熱移動の経路比較。矢印は経路であって量ではない。温度、保温時間、製品性能を予測しない。',safety:'熱湯、真空容器の破壊・穴あけ、実物の分解は行わない。',sources:[{"title":"国立科学博物館：魔法瓶技術の系統化調査","url":"https://sts.kahaku.go.jp/diversity/document/browse/2025_yoshida/"},{"title":"サーモス：魔法びんの秘密","url":"https://www.thermos.jp/craftmanships/"}]},
 {id:'ball-bearing',name:'ボールベアリング',no:49,concept:'転がる玉で軸を支える',parts:['外輪','内輪','転動体（玉）','保持器'],conditions:['内輪の回転 0°','内輪の回転 90°','内輪の回転 180°'],initial:0,question:'内輪と外輪の間に玉を置いて転がる構造にすると、何を助ける？',choices:['摩擦を完全になくす','軸の回転を止める','摩擦を抑え、軸の回転を支える'],correct:2,reason:'転がり軸受は玉などの転動体と軌道輪で軸の回転を支える。保持器は玉の間隔を保つ。摩擦はなくならず、荷重や潤滑などにも影響される。',limit:'外輪固定・滑りなしの理想化した平面の転がり。実機の玉数、軌道形状、荷重、摩擦係数や速度は再現しない。',safety:'実機の動く軸に近づかず、取り外しや回転実験は行わない。',sources:[{"title":"日本精工：ベアリングの基本","url":"https://www.nsk.com/jp-ja/tools-resources/abc-bearings/bearing-basics/"}]}
];
const copy=x=>JSON.parse(JSON.stringify(x)),by=new Map(items.map(x=>[x.id,x]));
function get(id){return by.has(id)?copy(by.get(id)):null;}
function fresh(id){const x=by.get(id);return x?{id,condition:x.initial,prediction:null,stage:0}:null;}
function valid(s){const x=s&&by.get(s.id);return !!x&&Number.isInteger(s.condition)&&s.condition>=0&&s.condition<x.conditions.length&&(s.prediction===null||Number.isInteger(s.prediction)&&s.prediction>=0&&s.prediction<x.choices.length)&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<=2&&(s.stage===0||s.prediction!==null);}
function act(s,action,value){
 if(!valid(s))return null;const x=by.get(s.id),n={id:s.id,condition:s.condition,prediction:s.prediction,stage:s.stage};
 if(action==='condition'&&Number.isInteger(value)&&value>=0&&value<x.conditions.length){n.condition=value;n.stage=0;n.prediction=null;}
 else if(action==='predict'&&s.stage===0&&Number.isInteger(value)&&value>=0&&value<x.choices.length)n.prediction=value;
 else if(action==='observe'&&s.stage===0&&s.prediction!==null)n.stage=1;
 else if(action==='explain'&&s.stage===1)n.stage=2;
 else if(action==='reset')return fresh(s.id);
 else return null;
 return n;
}
function model(id,condition){
 const x=by.get(id);if(!x||!Number.isInteger(condition)||condition<0||condition>=x.conditions.length)return null;
 if(id==='hole-punch'){const ratio=condition+2;return {inputArm:ratio,outputArm:1,forceRatio:ratio,description:'入力1に対する理想の出力：'+ratio+'。力点の距離を2・3・4と変えて比べよう。'};}
 if(id==='compass'){const radius=condition+2;return {radius,diameter:radius*2,description:'半径 '+radius+'、直径 '+radius*2+'（模型単位）。中心から円周のどの点までも半径は一定。'};}
 if(id==='vacuum-flask'){return {gas:condition===0,radiation:condition<2,solid:true,description:['気体を通る伝導・対流と放射の経路がある。口などの固体も熱を伝える。','気体を介する伝導・対流は抑えられる。放射と固体の経路は残る。','気体を介する伝導・対流に加え放射も抑える工夫。固体や放射の熱移動は完全にはなくならない。'][condition]};}
 const innerAngle=condition*Math.PI/2,R=100,r=16,innerR=R-r,orbit=innerAngle*innerR/(2*R),spin=-orbit*R/r;
 return {innerAngle,orbit,spin,R,r,innerR,outerR:R+r,description:'内輪が回ると、固定した外輪と内輪の間で玉が転がる。保持器は間隔を保つ。'};
}
function view(s){if(!valid(s))return null;const x=get(s.id);return {item:{id:x.id,name:x.name,no:x.no,concept:x.concept,parts:x.parts,conditions:x.conditions,question:x.question,choices:x.choices,limit:x.limit,safety:x.safety,sources:x.sources},state:{...s},observation:s.stage>=1?model(s.id,s.condition):null,explanation:s.stage===2?{correct:x.correct,matched:s.prediction===x.correct,reason:x.reason}:null};}
const api={list:()=>items.map(x=>({id:x.id,name:x.name,no:x.no,concept:x.concept})),get,fresh,valid,act,model,view};if(typeof module==='object')module.exports=api;else g.S58EXPANSION=api;
})(globalThis);
