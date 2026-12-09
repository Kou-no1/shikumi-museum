(function(g){'use strict';
// These are functional roles, not a real product's assembly/disassembly sequence.
const plans={
 ballpoint:{goal:'インクを紙に届けるしくみ',slots:[['インクをためておく','reservoir','インクが入っている部品を探そう。'],['先端の小さな球を支える','tip','ボールの周囲を支える金属部品だよ。'],['回って紙にインクを移す','ball','紙に直接触れて回転する部品だよ。']]},
 'mechanical-pencil':{goal:'芯を少しずつ出し、書けるようにするしくみ',slots:[['指で押して動きを始める','knock','指が直接触れる部品だよ。'],['芯をつかんで送る','chuck','芯をつかむ機構を探そう。'],['つかむ・離す動きを助ける','ring','チャックの開閉を制御する部品だよ。'],['チャックが開く間も芯を保つ','retainer','芯が落ちるのを防ぐ部品だよ。']]},
 stapler:{goal:'手の力で紙をとじるしくみ',slots:[['手の力を受け取る','handle','手で押す外側の部品だよ。'],['針を紙へ押す','driver','上から針を押し下げる部品だよ。'],['紙を通って紙をとめる','staple','紙に残る金属部品だよ。'],['下で針の先を曲げる','clincher','紙の下にある溝の付いた台だよ。']]},
 zipper:{goal:'服や袋を開け閉めするしくみ',slots:[['布に沿って歯を保持する','tape','歯を付けている帯状の部品だよ。'],['左右でかみ合う','elements','小さな歯が並んだ部品だよ。'],['歯を合わせたり離したりする','slider','引き手を動かすと一緒に移動する部品だよ。']]},
 bicycle:{goal:'ペダルの回転を後ろへ伝えるしくみ',slots:[['ペダルの回転を受ける','front','ペダルと一緒に回る歯車だよ。'],['歯車どうしをつないで回転を伝える','chain','輪になった部品だよ。'],['チェーンから回転を受ける','rear','後輪側にある歯車だよ。']]},
 'hand-pump':{goal:'空気を取り込んで送り出すしくみ',slots:[['外の空気を取り込む','inlet','空気を吸い込む向きに開く弁だよ。'],['空気が入る部屋になる','cylinder','ピストンが動く筒だよ。'],['部屋の大きさを変える','piston','ハンドルを押したり引いたりすると動くよ。'],['空気を送り、逆流を防ぐ','outlet','送り先に向かって開く逆止弁だよ。']]}
};
const crop={ballpoint:{reservoir:[225,20,170,165],tip:[225,145,170,110],ball:[260,195,103,100]},'mechanical-pencil':{knock:[245,0,130,102],chuck:[245,137,130,83],ring:[245,95,130,57],retainer:[260,218,100,51]},stapler:{handle:null,driver:[160,36,300,55],staple:[235,65,150,104],clincher:[135,216,350,85]},zipper:{slider:[250,210,120,75],elements:[193,50,234,174],tape:[150,70,100,160]},bicycle:{front:[45,53,200,200],chain:[225,53,220,185],rear:[440,98,100,100]},'hand-pump':{piston:[198,175,205,56],inlet:[90,328,115,44],cylinder:[195,200,210,180],outlet:[395,328,120,44]}};
// New exhibits derive role prompts and hints from the same checked data records.
const data=typeof module==='object'?require('./data.js'):g.MUSEUM;
for(const o of data.objects)if(!plans[o.objectId])plans[o.objectId]={goal:o.intro,slots:o.parts.map(p=>[p.function,p.partId,p.detail])};
Object.assign(crop,{
 umbrella:{runner:[275,235,95,90],stretcher:[300,140,125,150],rib:[296,42,125,215],shaft:[275,22,76,295]},
 scissors:{grip:[75,60,145,210],pivot:[288,131,50,55],blade:[315,65,190,190]},
 'music-box':{spring:[55,97,100,115],drum:[208,101,123,110],comb:[320,125,220,60],governor:[73,247,113,65]},
 fan:{motor:[127,111,130,107],blades:[296,74,90,192],guard:[273,46,119,233]},
 camera:{lens:[214,54,64,225],sensor:[398,54,44,225],processor:[482,117,110,100]},
 refrigerator:{compressor:[60,58,200,77],condenser:[359,58,202,77],restriction:[359,218,202,77],evaporator:[60,218,200,77]}
});
function check(id,placed,partId){const plan=plans[id];if(!plan||!Array.isArray(placed)||placed.length>plan.slots.length||placed.some((p,i)=>p!==plan.slots[i][1]))throw Error('invalid placement state');if(placed.length===plan.slots.length)return {status:'complete',placed:[...placed]};const slot=plan.slots[placed.length];if(placed.includes(partId)||!plan.slots.some(s=>s[1]===partId))return {status:'invalid',placed:[...placed]};if(slot[1]!==partId)return {status:'retry',placed:[...placed],hint:slot[2]};const next=[...placed,partId];return {status:next.length===plan.slots.length?'complete':'correct',placed:next};}
const api={plans,crop,check};if(typeof module==='object')module.exports=api;else g.ASSEMBLY=api;
})(globalThis);
