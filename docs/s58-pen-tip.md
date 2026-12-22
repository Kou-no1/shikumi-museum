# ペン先のひみつ　2026-12-22

開発用の lab3d/nib.html と lab3d/nib.html#pencil を追加。研究室の既存のボールペン・シャープペンシルも同じThree.js形状を使う。既存の３段階表示では従来どおり最後に筆跡を出す。単独展示では連続して描く。親サイト、保存形式、調査記録、公開対象は変更しない。

## 観察

- ボールペンを右に動かす。ペン先に合わせた視点で紙は左へ進む。すべりなしで、半径 r と移動量 d に対し回転角は −d/r。黄色は回転を追う印。青い帯と水色の粒は表面から紙への経路を示す記号。すでにインクがついた球を扱い、線は接触点から連続して伸びる。インクを抜くと回転だけが残り、紙から離すと回転も筆跡もなくなる。慣性・流量・粘度・製品固有の受座形状は省略。
- シャープペンシルは比較展示の１回目の状態を補間。固定、送り、開放、後退、再固定。リングと３本のつめは開閉を強調。ばね、芯の引き戻しや消耗は省略。分解は説明用配置で実物の手順を示さない。
- 発問例「玉が回れば、いつでも線が書けるかな」「つめが開いたとき、どこがしんを支えるかな」。実物を分解しない。
- 根拠は[パイロットの解説](https://www.pilot.co.jp/support/ballpen/1120630707879.html)と[日本筆記具工業会の部品解説](https://www.jwima.org/knowledge/types/mechanical-pencil/structure/)。図と模型は独自に制作。実寸の設計図や流体計算ではない。

## 動作確認

既存の scripts/prepare-s58-3d.cjs で Three.js r180 を準備。node tests/nib.test.mjs と Playwright の node tests/nib.smoke.cjs を実行。試験用ブラウザは S58_BROWSER_PATH で指定可能。旧展示は tests/knock.test.cjs、tests/pair.test.mjs、tests/knock.smoke.cjs、tests/pair.smoke.cjs で検査。開発SW v14 の3D一式は従来のオフライン準備で保存する。実機・専門確認・本番反映は別途。
