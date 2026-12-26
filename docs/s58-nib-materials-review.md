# S58 ペン先の質感表現・PR #7 再レビュー用記録

2026-12-24 / 開発展示のみ。マージ・公開なし。

## 比較画像

撮影時のビューポートは390×844、1366×768、DPR 1。通常のUIにて同じ初期視点・拡大率で操作した。
各画像の左から A = PR #6 (e6f0849)、B = 修正前PR #7 (fe3b098)、C = 再修正。
PNGは初期状態、JPEGは比較用に連結した画像。画素検査には圧縮前のPNGを使用した。

| 状態 | 390px | 1366px |
|---|---|---|
| 初期状態 | [比較](s58-nib-390.png) | [比較](s58-nib-1366.png) |
| 書き終わり | [比較](s58-nib-390-written.jpg) | [比較](s58-nib-1366-written.jpg) |
| 紙から離した状態 | [比較](s58-nib-390-lift.jpg) | [比較](s58-nib-1366-lift.jpg) |
| インクなし | [比較](s58-nib-390-dry.jpg) | [比較](s58-nib-1366-dry.jpg) |
| 分解 | [比較](s58-nib-390-apart.jpg) | [比較](s58-nib-1366-apart.jpg) |
| 玉の選択 | [比較](s58-nib-390-selected.jpg) | [比較](s58-nib-1366-selected.jpg) |

## 変更

PR #6の照明・描画設定と教材の材質を戻した。64px PMREMの環境マップは金属球と受け皿にだけ適用。
単一の64×64 DataTextureによる接地影をpaperの子として追加。分解時は消え、liftに応じて薄くなる。
環境マップの読込・RoomEnvironmentの生成・PMREM生成の失敗時には接地影を含めて省略し、元の3D表示を使用。
SW v16は旧lab3d専用キャッシュ内のThree.js本体の準備有無を確認し、新キャッシュのoptionalを取得する。失敗時は2Dで継続。親キャッシュに触れない。

## 検査

- node scripts/prepare-s58-3d.cjs (724,947 bytes)
- node --test tests/nib.test.mjs tests/knock.test.cjs tests/pair.test.mjs
- node tests/nib.smoke.cjs
- node tests/knock.smoke.cjs
- node tests/pair.smoke.cjs
- node tests/nib-migration.smoke.cjs
- migration: v14準備済み→v16、v15準備済み→v16、v15空→v16、optional取得失敗→v16。旧workerのinstall/prepare動作を再現。サーバー停止後、準備済みは3D、未準備・失敗は2D。
- 筆跡・目盛りは接地影の外側の同一座標で比較。390pxで筆跡141・目盛り44画素、1366pxで筆跡370・目盛り80画素を抽出し、A/CでRGB各チャネル差2超過は0。色候補は基準の筆跡RGB(21,66,208)±2、目盛りRGB(71,96,116)±5。紙の帯かつ横位置32%以下/68%以上を使用。スモークでは同じ環境で環境マップ非適用時と比較。

## 描画の参考計測

Chromium / SwiftShader / Three.js r180、560×520、DPR 1、初期化には初回描画およびGPU同期（readPixels/finish）を含む。各版3回の初期化の中央値、各初期化後8コマ×3回のコマ描画・同期時間の中央値。
並行スモーク終了後に独立して計測。端末実測やPMREM単独の計測ではない。

| 版 | 初期化ms | 1コマms |
|---|---:|---:|
| A | 311.6 | 70.9 |
| B | 1282.6 | 230.4 |
| C | 730.7 | 120.4 |

CはBから初期化約43%、1コマ約48%短縮。Aよりは重い。実機（Chromebook・iPad等）、Safari・Firefox、実機GPU性能は未確認。
