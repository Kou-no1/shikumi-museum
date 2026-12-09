(function(g){'use strict';
// Independent educational diagrams; coordinates are conceptual, not actual dimensions.
const models={
 ballpoint:[{name:'インクが届く',desc:'インクがチップを通ってボールの表面に付く。'},{name:'ペンを動かす',desc:'紙との接触でボールが回転し、表面のインクが紙の方へ運ばれる。'},{name:'線が残る',desc:'紙にインクが移り、線になる。筆記線の幅はボールの直径と同じとは限らない。'}],
 'mechanical-pencil':[{name:'筆記できる状態',desc:'チャックが芯をつかみ、筆記中に芯が戻らないようにする。'},{name:'ノックして送る',desc:'チャックと芯が前へ移動し、リングとの相対位置が変わるとチャックが開く。'},{name:'ノックを離す',desc:'芯戻り止めが芯を保ち、チャックが戻って再び芯を固定する。'}],
 stapler:[{name:'押す前',desc:'紙の上に針があり、紙の下に曲げ台がある。'},{name:'紙を通す',desc:'ドライバに押された針の先が紙を通る。'},{name:'針が曲がる',desc:'針先が曲げ台の溝に沿って内側へ曲がり、紙をとじる。内側に曲げるタイプの例。'}],
 zipper:[{name:'開いている',desc:'スライダーの上は左右の歯が離れている。'},{name:'半分閉じる',desc:'スライダーを上げると、内部の分岐した通路が左右の歯を合わせる。'},{name:'閉じる',desc:'左右の歯が下から順にかみ合う。スライダーを下げると逆に開く。'}]
};
Object.assign(models,{
 umbrella:[{name:'閉じた状態',desc:'下ろくろが下にあり、親骨が中棒に近い。'},{name:'開いている途中',desc:'下ろくろが上がり、長さの変わらない受骨が親骨を押し広げる。'},{name:'開いた状態',desc:'親骨が広がって生地を支える。実物でははじきなどで固定する。'}],
 scissors:[{name:'刃を開く',desc:'2枚の刃と持ち手が同じ支点を中心に回転する。'},{name:'持ち手を近づける',desc:'手の力によるモーメントが刃へ伝わる。'},{name:'根元と先を比べる',desc:'同じモーメントなら支点に近い位置で大きな力を得やすい。力は垂直方向の理想比較。'}],
 'music-box':[{name:'ピンが近づく',desc:'ゼンマイの力でシリンダーが回り、ピンが櫛歯に近づく。'},{name:'歯を押す',desc:'ピンが櫛歯を押してたわませる。'},{name:'歯が離れて振動',desc:'ピンが通り過ぎ、櫛歯が振動して音が生じる。振動は誇張した概念表示。'}],
 fan:[{name:'停止中',desc:'モーターと羽根は止まっている。'},{name:'羽根が回る',desc:'モーターの軸が羽根を回し、空気に力を加える。'},{name:'空気が流れる',desc:'空気が後方から前方へ流れる。矢印は流れの向きで風速を示さない。'}],
 camera:[{name:'光が入る',desc:'被写体の一点から出た光がレンズに向かう。'},{name:'像をつくる',desc:'光が屈折し、センサー面の一点へ集まる。単レンズの理想モデル。'},{name:'信号を処理する',desc:'センサーが光を電気信号へ変え、画像処理部が画像データを作る。'}],
 refrigerator:[{name:'圧縮',desc:'電気で動く圧縮機が気体の冷媒を圧縮する。'},{name:'凝縮・放熱',desc:'凝縮器で冷媒が熱を庫外へ放出し、液体になる。'},{name:'減圧',desc:'減圧部を通過して圧力が下がる。液体と気体が混ざる場合がある。'},{name:'蒸発・吸熱',desc:'蒸発器で冷媒が蒸発して庫内側から熱を受け取る。気体は圧縮機へ戻る。'}]
});
// A two-link symmetric umbrella section. All lengths remain constant across states.
function umbrellaGeometry(stage){if(!Number.isInteger(stage)||stage<0||stage>2)throw RangeError('invalid umbrella stage');const d=[218,150,82][stage],a=110,b=120,L=190,c=(d*d+a*a-b*b)/(2*d*a),t=Math.sqrt(1-c*c);return {anchor:[310,55],runner:[310,55+d],joint:[310+a*t,55+a*c],tip:[310+L*t,55+L*c],ribLength:L,stretcherLength:b};}

function draw(canvas,id,stage,high=false){const a=models[id];if(!a||!Number.isInteger(stage)||stage<0||stage>=a.length)throw Error('unknown stage');const x=canvas.getContext('2d'),w=canvas.width,h=canvas.height;const ink=high?'#000':'#123e51',blue=high?'#222':'#246a9b',orange=high?'#000':'#a74c16',metal=high?'#ddd':'#cbd5d8',paper='#fffefa';
const line=(p,col=ink,width=4)=>{x.beginPath();x.strokeStyle=col;x.lineWidth=width;x.lineJoin='round';x.lineCap='round';p.forEach(([u,v],i)=>i?x.lineTo(u,v):x.moveTo(u,v));x.stroke()};
const rect=(a,b,c,d,fill=metal,stroke=ink)=>{x.fillStyle=fill;x.fillRect(a,b,c,d);x.strokeStyle=stroke;x.lineWidth=3;x.strokeRect(a,b,c,d)};
const circ=(a,b,r,fill=metal,stroke=ink)=>{x.beginPath();x.arc(a,b,r,0,2*Math.PI);x.fillStyle=fill;x.fill();x.strokeStyle=stroke;x.lineWidth=3;x.stroke()};
const label=(t,a,b,size=19,col=ink)=>{x.fillStyle=col;x.textAlign='center';x.font=`bold ${size}px sans-serif`;x.fillText(t,a,b)};
const arrow=(a,b,c,d)=>{line([[a,b],[c,d]],orange,4);let k=Math.atan2(d-b,c-a);line([[c-12*Math.cos(k-.55),d-12*Math.sin(k-.55)],[c,d],[c-12*Math.cos(k+.55),d-12*Math.sin(k+.55)]],orange,4)};
x.clearRect(0,0,w,h);x.fillStyle=paper;x.fillRect(0,0,w,h);
if(id==='ballpoint'){
 rect(243,40,134,118,metal);rect(265,40,90,119,blue,blue);line([[243,158],[270,224],[279,245]],ink,9);line([[377,158],[350,224],[341,245]],ink,9);line([[310,155],[310,199]],blue,13);circ(310,237,37,'#b9c8ce');const t=stage*Math.PI*.78;line([[310,237],[310+25*Math.sin(t),237-25*Math.cos(t)]],blue,7);rect(104,275,412,22,'#fff');if(stage>0){arrow(389,192,462,192);line([[218,271],[310,271]],blue,5);if(stage===2)line([[116,271],[310,271]],blue,5);}
 label('インク',310,28);label('チップ',147,170);line([[195,175],[252,185]],ink,2);label('ボール',435,249);line([[396,245],[349,238]],ink,2);label('紙',310,322);if(stage>0)label('ペンの移動',430,175,16,orange);
}else if(id==='mechanical-pencil'){
 const y=stage===1?20:0, open=stage===1;rect(270,28+y,80,45,'#dce8e8');label('ノックボタン',310,20,17);line([[310,73+y],[310,142+y]],ink,7);rect(260,110,100,28,metal);label('チャックリング',462,132,17);line([[380,127],[360,127]],ink,2);const gap=open?18:7;line([[280,140+y],[310-gap,180+y],[310-gap,205+y]],ink,12);line([[340,140+y],[310+gap,180+y],[310+gap,205+y]],ink,12);label('芯チャック',150,186+y);line([[205,182+y],[275,182+y]],ink,2);line([[310,93],[310,stage===0?287:309]],'#303030',8);rect(278,231,23,19,'#768e91');rect(319,231,23,19,'#768e91');label('芯戻り止め',452,244,17);line([[375,242],[342,242]],ink,2);rect(295,256,30,28,'#e4e8e7');label(open?'開いている':'芯を保持',125,232,17,orange);if(stage===1)arrow(389,44,389,88);if(stage===2)arrow(389,88,389,44);label('芯',356,309,17);
}else if(id==='stapler'){
 const sy=[78,125,160][stage];rect(180,sy-28,260,25,metal);label('ドライバ',310,sy-35,18);rect(145,222,330,68,metal);line([[244,223],[259,230],[300,230]],ink,3);line([[376,223],[361,230],[320,230]],ink,3);line([[258,sy],[362,sy]],ink,7);if(stage===2){line([[258,sy],[258,216],[278,219],[304,216]],ink,7);line([[362,sy],[362,216],[342,219],[316,216]],ink,7);}else{line([[258,sy],[258,sy+90]],ink,7);line([[362,sy],[362,sy+90]],ink,7);}for(let j=0;j<4;j++)rect(140,167+j*12,340,12,'#fff'); // overlay paper; staple upper and lower portions re-emphasized below
 line([[258,sy],[362,sy]],ink,7);if(stage===0){line([[258,sy],[258,162]],ink,7);line([[362,sy],[362,162]],ink,7);}if(stage===1){line([[258,sy],[258,sy+103]],ink,7);line([[362,sy],[362,sy+103]],ink,7);}if(stage===2){line([[258,sy],[258,216],[278,219],[304,216]],ink,7);line([[362,sy],[362,216],[342,219],[316,216]],ink,7);}label('クリンチャ（曲げ台）',310,318,17);label('紙',513,198,17);label('針',110,128,17);if(stage>0)arrow(487,48,487,123);
}else if(id==='zipper'){
 const slider=[247,168,65][stage];const cx=310;const point=(side,y)=>cx+side*(y<slider?Math.min(80,18+(slider-y)*.38):18);for(const side of [-1,1]){const pts=[];for(let y=28;y<=304;y+=4)pts.push([point(side,y)+side*32,y]);line(pts,high?'#777':'#557a91',52);for(let y=32;y<=298;y+=14){let yy=y+(side===1?6:0);if(yy>304)continue;const a=point(side,yy);line([[a+side*12,yy],[yy>=slider?cx-side*8:a-side*8,yy]],ink,8);}}
 rect(cx-49,slider-23,98,46,metal);line([[cx-28,slider-19],[cx,slider+5],[cx,slider+22]],ink,5);line([[cx+28,slider-19],[cx,slider+5]],ink,5);label('スライダー',476,slider+7,17);line([[408,slider],[363,slider]],ink,2);label('歯',124,54);label('テープ',120,300,17);if(stage>0)arrow(540,slider+50,540,slider-35);label(stage===0?'開く方向 ↓':'閉じる方向 ↑',480,323,16,orange);

}else if(id==='umbrella'){
 const v=umbrellaGeometry(stage),[ax,ay]=v.anchor,[rx,ry]=v.runner,[jx,jy]=v.joint,[tx,ty]=v.tip;
 line([[ax,32],[ax,310]],ink,8);line([[ax,ay],[tx,ty]],blue,8);line([[ax,ay],[620-tx,ty]],blue,8);
 line([[rx,ry],[jx,jy]],orange,6);line([[rx,ry],[620-jx,jy]],orange,6);circ(ax,ay,9);circ(jx,jy,7);circ(620-jx,jy,7);rect(rx-13,ry-10,26,20,metal);
 label('親骨',480,40);line([[455,47],[(ax+tx)/2,(ay+ty)/2]],ink,2);label('受骨',510,185);line([[480,180],[(rx+jx)/2,(ry+jy)/2]],ink,2);label('下ろくろ',125,ry+5,17);line([[185,ry],[rx-16,ry]],ink,2);label('中棒',392,312,17);line([[360,303],[ax,298]],ink,2);if(stage>0)arrow(273,ry+35,273,ry-18);
}else if(id==='scissors'){
 const a=[.47,.24,.045][stage],cx=310,cy=157;for(const sign of [-1,1]){const dx=Math.cos(a),dy=sign*Math.sin(a);line([[cx-128*dx,cy-128*dy],[cx,cy],[cx+172*dx,cy+172*dy]],blue,15);circ(cx-155*dx,cy-155*dy,27,'#fffefa',blue);line([[cx+12*dx,cy+12*dy],[cx+172*dx,cy+172*dy]],ink,5);}circ(cx,cy,13,metal);label('持ち手（力点）',130,35);label('支点',310,125);label('刃（作用点）',493,35);line([[310,128],[310,141]],ink,2);if(stage===1){arrow(155,66,155,110);arrow(155,253,155,205);}if(stage===2){circ(354,157,8,orange);circ(470,157,8,metal);label('根元',354,213,17);label('刃先',470,213,17);label('同じモーメントなら根元の方が大きな力',310,304,18);}
}else if(id==='music-box'){
 rect(62,110,84,90,metal);circ(104,155,25,'#fffefa');label('ゼンマイ',104,96);line([[146,155],[220,155]],ink,7);circ(266,155,50,metal);const pAngle=[-.85,.18,.85][stage];const px=266+63*Math.cos(pAngle),py=155+63*Math.sin(pAngle);line([[266+44*Math.cos(pAngle),155+44*Math.sin(pAngle)],[px,py]],orange,10);label('シリンダー断面',265,80,17);label('ピン',355,68,17);line([[349,75],[px,py]],ink,2);rect(495,125,35,100,metal);const tipY=stage===1?170:145;line([[500,145],[420,145],[325,tipY]],blue,8);label('櫛歯（1本）',430,119,17);if(stage===2){for(let i=0;i<3;i++)line([[327,132+i*12],[348,124+i*12]],orange,2);label('振動 → 音',421,245,18,orange);}rect(80,257,95,40,metal);label('調整機構',127,282,14);line([[127,257],[127,208]],ink,2);label('※配置は機能を示す概念図',350,320,16);
}else if(id==='fan'){
 rect(136,125,110,78,metal);label('モーター',191,113);line([[246,164],[324,164]],ink,9);circ(324,164,12);const a=[0,.42,1.04][stage];for(const d of [-1,1]){const k=Math.cos(a)*d;line([[324,164],[324+44*k,164+83*d]],blue,16);}rect(280,61,99,206,'rgba(180,190,192,.12)');for(let i=0;i<7;i++)line([[285+i*14,65],[285+i*14,263]],ink,1);label('ガード',335,50);label('羽根',422,102);line([[398,108],[351,122]],ink,2);if(stage>0){for(let i=0;i<(stage===2?3:1);i++){let yy=105+i*60;arrow(49,yy,121,yy);arrow(397,yy,550,yy);}label('空気の流れ →',475,310,17,orange);}else label('停止中',310,310,18);
}else if(id==='camera'){
 const object=[65,90],lensX=245,focus=[415,236];line([[42,165],[545,165]],metal,2);circ(...object,8,orange);label('被写体の一点',95,63,16);x.beginPath();x.ellipse(lensX,165,22,102,0,0,Math.PI*2);x.fillStyle='#b4dce3';x.fill();x.strokeStyle=ink;x.lineWidth=3;x.stroke();label('レンズ',lensX,48);rect(415,65,14,201,metal);label('センサー',422,47,17);rect(490,125,91,76,metal);label('画像処理',535,155,15);label('部',535,178,15);for(const h of [90,165,232]){line([object,[lensX,h]],orange,3);if(stage>0)line([[lensX,h],focus],orange,3);}if(stage>0)circ(...focus,5,orange);if(stage===2){arrow(429,164,488,164);label('電気信号',459,115,14,orange);label('画像データ',535,241,16);}label('※光の経路は単レンズの模式図',310,320,16);
}else if(id==='refrigerator'){
 const nodes=[[64,62,192,65,'圧縮機'],[364,62,192,65,'凝縮器'],[364,224,192,65,'減圧部'],[64,224,192,65,'蒸発器']];for(let i=0;i<nodes.length;i++){const [a,b,c,d,t]=nodes[i];rect(a,b,c,d,i===stage?(high?'#bdbdbd':'#f5d3a1'):metal);label(t,a+c/2,b+39,20);if(i===stage)label('いまの工程',a+c/2,b+d+20,14,orange);}arrow(256,94,364,94);arrow(460,129,460,218);arrow(364,255,256,255);arrow(160,223,160,130);label('冷媒の循環',310,170,19);arrow(460,60,460,20);label('庫外へ熱',535,24,16);arrow(160,326,160,292);label('庫内側の熱',92,326,15);if(stage===0)label('電気の仕事',160,48,15,orange);
}}
const api={models,draw,umbrellaGeometry};if(typeof module==='object')module.exports=api;else g.MECHANISMS=api;
})(globalThis);
