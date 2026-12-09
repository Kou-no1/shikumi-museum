(function(g){'use strict';
// Comparison questions are original and concern functional models, not actual disassembly.
const D=typeof module==='object'?require('./data.js'):g.MUSEUM;
const G=typeof module==='object'?require('./gallery.js'):g.GALLERY;
const pairs=[
{id:'write',title:'文字を書く道具',left:'ballpoint',right:'mechanical-pencil',goal:'紙に跡を残すしくみを比べよう。',common:'どちらも手の動きで紙に文字や線を残す。',difference:'ボールペンはボールが回転してインクを移す。シャープペンシルは送り出した芯で紙に跡を残す。',question:'紙にインクを運ぶために回転する部品があるのは？',choices:['ボールペン','シャープペンシル','どちらも同じしくみ'],correct:0,reason:'ボールペンの先端のボールが回ってインクを紙に移す。'},
{id:'hand-force',title:'手の力を伝える道具',left:'scissors',right:'stapler',goal:'手の力がどこに届くかを比べよう。',common:'どちらも手の力を別の部分に伝えて仕事をする。',difference:'洋ばさみは支点のまわりで刃を動かして切る。ホチキスはドライバで針を押し下げ、曲げ台で針を曲げる。',question:'紙を通った金属の針を曲げる部品を持つのは？',choices:['ハサミ','ホチキス','どちらも同じしくみ'],correct:1,reason:'ホチキスではクリンチャが針の先を曲げる。'},
{id:'air',title:'空気を動かす道具',left:'hand-pump',right:'fan',goal:'空気を送るために働く部品を比べよう。',common:'どちらも空気を移動させる。',difference:'手動ポンプはピストンで空気を圧縮し、弁で流れを制御する。扇風機はモーターで羽根を回し、空気の流れをつくる。',question:'空気の逆流を防ぐ弁が重要なのは？',choices:['手動ポンプ','扇風機','どちらも同じしくみ'],correct:0,reason:'手動ポンプでは弁で流れの向きを制御する。'},
{id:'rotation',title:'回転を利用する道具',left:'bicycle',right:'music-box',goal:'回転が何に使われるかを比べよう。',common:'どちらも部品の回転を別の働きにつなげる。',difference:'自転車はチェーンで歯車の回転を伝える。シリンダー型オルゴールは回転する筒のピンで櫛歯を弾き、音を出す。',question:'回転する部品が金属の歯を弾いて音を出すのは？',choices:['自転車の伝動','オルゴール','どちらも同じしくみ'],correct:1,reason:'オルゴールのシリンダーのピンが櫛歯を弾く。'},
{id:'energy',title:'電気を使う家電',left:'fan',right:'refrigerator',goal:'電気を使って何を移動させるかを比べよう。',common:'どちらも電気のエネルギーを利用する。',difference:'扇風機は羽根で空気を送る。一般的な冷蔵庫は冷媒の循環で庫内の熱を庫外に運ぶ。',question:'冷媒の循環によって庫内から熱を運ぶのは？',choices:['扇風機','冷蔵庫','どちらも同じしくみ'],correct:1,reason:'冷蔵庫は蒸発器で熱を受け取り、凝縮器で庫外へ放出する。'}];
const find=id=>pairs.find(p=>p.id===id);
const object=id=>D.objects.find(o=>o.objectId===id);
function stage(id,side,index){const p=find(id);if(!p||!['left','right'].includes(side))throw RangeError('比較対象がありません');const o=object(p[side]);return {object:o,...G.state(o,index)};}
function check(id,index){const p=find(id);if(!p||!Number.isInteger(index)||index<0||index>=p.choices.length)return null;return {correct:index===p.correct,reason:p.reason};}
const api={pairs,find,object,stage,check};if(typeof module==='object')module.exports=api;else g.COMPARE=api;
})(globalThis);
