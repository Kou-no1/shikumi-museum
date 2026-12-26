# S58 PR #8 再修正 — 軽量な金属材質（v18）

対象: feature/s58-knock-materials / 直前 bb1ecfcd516e4cdf6e11a5610805f7b358dba93c。比較起点 PR #7 58d664b4b94a7964fb7092900b84315a4b1b7638。従来の環境マップ案は本稿で置き換える。旧比較画像と旧報告書は履歴資料。

## 実装
- engine の studio 条件を nib のみに戻し、knock の appearance 指定と buildPen の環境引数を削除。engine.mjs と knock.mjs は PR #7 とバイト一致。
- 対象の3部品だけ MeshPhongMaterial に変換。既存の color・side を引き継ぎ、置換元は dispose。その他の部品は既存 MeshStandardMaterial、形・動き・照明・判定・保存は変更しない。
- ばね選択時は既存の emissive を暖色の 0x805020 に強め、四隅の淡い金色（0xffe4a0）のマーカーを表示。選択以外では非表示。マーカーは装飾のみ（判定・ピッキング対象外、影なし、3D描画破棄時にdispose）。金色の本体は維持。最初の発光のみの試作は390pxで差が小さかったので四隅表示を追加した。

| 部品 | specular | shininess |
|---|---|---:|
| ばね | 0xb09060 | 50 |
| 芯先円すい | 0x999999 | 70 |
| 先端の玉 | 0xffffff | 80 |

## 比較画像（左 PR #7、右 今回）
既定視点、Chromium/SwiftShader、DPR1、8コア相当の標準品質。「通常」は中を見る・非選択。

| 状態 | 390×844 | 1366×768 |
|---|---|---|
| 通常 | [画像](s58-knock-phong-390-inside.jpg) | [画像](s58-knock-phong-1366-inside.jpg) |
| ばね選択 | [画像](s58-knock-phong-390-selected.jpg) | [画像](s58-knock-phong-1366-selected.jpg) |

[今回の非選択と選択の対比（390px）](s58-knock-phong-390-selection.jpg)。ばねの巻きと選択の目印は見える。先端の玉は既存比率のため通常のスマホ表示では依然小さい。

## 実施済み
- prepare-s58-3d: Three.js r180、724,947 bytes。
- node --test tests/*.test.*: 7ファイル合格。
- nib、knock、pair、lab3d、knock-materials、nib-migration smoke 全合格。390pxでは選択による20以上の画素値差405画素、1366pxでは2833画素。選択解除でフレームが一致。RoomEnvironmentへのリクエストなし（取得を拒否しても3D）。
- nib: 元の nib.mjs、nib-geometry.mjs、nib-model.mjs は PR #7 と同じblob。PR #7 engine と今回の4姿勢のWebGL生フレームバッファ SHA256 が完全一致。既存の教材色・目盛りのテストも合格。
- SW v18。v14/15/16/17からの8条件、準備済み・未準備およびoptional失敗、HTTPサーバー停止後にnibとknockの3D/2Dを確認。旧workerがキャッシュした古いgeometryのマーカーがv18のキャッシュに混入せず、現行のgeometryとバイト一致することを検証。旧workerは版番号等を戻して再現し、古いgeometryの応答を番兵で置き換えて検査。旧キャッシュ自体を削除する処理は加えていないが、新SWはv18のキャッシュのみを取得元に使用。

## 性能
Chromium/SwiftShader、DPR1、8コア相当のUI、1366×768。画面テスト終了後、測定順を A→B と B→A に逆転し2回。表示までの時間は独立ブラウザーコンテキストを各3回、3Dボタン押下から表示フラグと同期描画まで（計6回）。同期付き初期化・1コマは560×520、3マウント×12分割姿勢×2回（計72コマ）、draw直後のreadPixels/finishを含む。中央値。

| 測定 | PR #7 | 今回 | 変化 |
|---|---:|---:|---:|
| 3Dボタン→表示 | 1778.25ms | 1250.75ms | -29.7% |
| エンジン初期化（同期付き、モジュール既読込） | 601.50ms | 907.95ms | +50.9% |
| 1コマ | 72.80ms | 96.80ms | +33.0% |

各回のログの中央値 A→B: 表示 1691.1→1218.8ms、同期初期化 691.3→928.3ms、同期コマ 79.3→87.2ms。B→A: 表示 1803.4→1485.3ms、同期初期化 511.7→887.6ms、同期コマ 70.8→101.3ms（表は前→後に揃えた）。初回のブラウザ表示はばらつきが大きい。全体中央値は偶数サンプルの中央2値の平均。表示時間は改善した一方、同期付きの初期化・描画は基点より遅い。RoomEnvironmentは生成しないが、この計測だけでは軽い材質によってフレーム速度が改善したとはいえない。実機確認を推奨する。

再現: S58_BROWSER_PATH=<Chromium> S58_REFERENCE_DIR=<PR #7 checkout> S58_METRICS=bench node tests/knock-materials.perf.cjs（逆順は S58_ORDER=BA）。

## 未実施・不合格
- 自動テスト不合格なし。性能目標の数値基準は指定されていないが、同期付きコマの中央値の悪化は要確認事項。
- Chromebook・iPad実機、Safari・Firefox、実GPU、30往復のメモリ再測定は未実施。
- Claude第三者レビュー、マージ・本番公開なし。
