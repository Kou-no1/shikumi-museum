# ふたつのノック（開発版）

2026-12-22。前回のボールペン差分を 0d8bab2 に統合。lab3d/pair.html は平面の断面図で出口の位置をそろえ、奥行きによる見かけの差を避ける。上段は knock-model.mjs の回転カム式と同じ変位を使用。下段は筆記できる芯が入った一般的な後端ノック式。１目盛りは説明上の１回分で実寸とは異なる。送り、解放、後退、再把持を順に表示する。戻り止めを固定し、チャックリング、わずかな引き戻し、芯の消耗は省略。回転子は軸回りの角度を円盤に置き換えた記号。

[日本筆記具工業会の部品と動作の解説](https://www.jwima.org/knowledge/types/mechanical-pencil/structure/) を参照。図は独自作成。ボールペンの資料は s58-knock-v30.md に記載。

２回目の予想は任意。４回後に「もう一度」で初期化。開発用SWのみv13。公開ゲートは変更しない。
検証は node tests/knock.test.cjs、node tests/pair.test.mjs、Playwright環境の node tests/pair.smoke.cjs。3D全体の試験は別途依存ファイルを準備して実施する。
