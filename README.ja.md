# OpenFront パターンエディタ

[OpenFront.io](https://openfront.io) のパターン（コスメティック）をブラウザで作るエディタです。対称描画・継ぎ目のないタイル確認・マップ上のプレビュー・公式パターンのギャラリー閲覧・Base64 コードの書き出しに対応しています。

[English README](README.md)

## 機能

- **対称描画** — 左右 / 上下 / 4分割 / 回転(×2・×4) / 斜め / 8方向。ガイド線を表示し、すべてのツールに適用されます。
- **タイルモード** — 隣のタイルを表示し、端をまたいで描いた線が反対側につながります。
- **ツール** — ペン(ピクセルパーフェクト)・消しゴム・直線(Shiftで45°)・四角・楕円・円・星・塗り・網掛け・ディザ(自作パターンのブラシ。キャンバス座標に揃う)・スタンプ・パーツ棚(選択範囲を部品として保存し、全プロジェクト共通で使え、専用のパーツ編集モードでフル機能のエディタから新規作成・更新もできる。回転/反転/ランダム向き/間隔つきで貼付、対称モード連動、繰り返し/鏡映/A-B市松での敷き詰め)・選択(コピー/切り取り/貼付/ブラシ反転)・移動。右クリック/Altで消去。
- **変形** — 回転・反転・白黒反転・ループ移動(矢印キー)・サイズ変更・スケール。
- **プレビュー** — 繰り返しタイル・OpenFront 実マップ上の領土表示(チームカラーのシミュレーション付き)・3×3 継ぎ目チェック。
- **ギャラリー** — `cosmetics.json` を読み込み、パレット付きでパターンを開けます。
- **プロジェクト** — 今のパターンを名前付きプロジェクトとして保存し、節目ごとにバージョンを追加、サムネイル付きで好きな時点に戻せます。JSON でバックアップ・移行も可能。
- **入出力** — Base64 コード・共有リンク・Discord用テキスト・開発用スニペット・PNG・画像からの変換。
- **モバイル対応** — ポインタ入力、2本指パン、ピンチ拡大縮小。
- **ショートカット** — 新配置と従来配置(P L F H S C T …)を用意。既存ユーザーには初回に選択ポップアップを表示し、各キーは再割り当て可能です。
- **オフライン対応** — 一度開けば接続なしでも使えます。新バージョンは自動で検知され、**更新** ボタンで適用されます。
- **English / 日本語** 切替。

プレビュー機能は <https://brayflex.github.io/openfront-utility/> を参考にしました。

プレビューのマップ地形は [OpenFront](https://github.com/openfrontio/OpenFrontIO/tree/main/resources/maps)(© OpenFront Inc. and contributors、[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/))のデータです。更新は `node Scripts/FetchMaps.mjs` で行います。

## セットアップ（`git clone` から）

```sh
git clone https://github.com/Aotumuri/openfront-utility.git
cd openfront-utility
pnpm install
pnpm dev
```

## 2回目以降の起動

```sh
cd openfront-utility
pnpm dev        # http://localhost:5173
```

## 主なコマンド

| コマンド      | 用途                                                        |
| ------------- | ----------------------------------------------------------- |
| `pnpm dev`    | 開発サーバー起動                                            |
| `pnpm build`  | 型チェックして `dist/` にビルド(相対パス、GitHub Pages対応) |
| `pnpm test`   | ユニットテスト(Vitest)                                      |
| `pnpm lint`   | ESLint                                                      |
| `pnpm format` | Prettier                                                    |

## ギャラリーの読み込み

`https://api.openfront.io/cosmetics.json` はボット対策で保護されており、ページからの自動取得が失敗することがあります。ブラウザでURLを開いてJSONをコピーし、**ギャラリー**タブに貼り付ける（または保存したファイルを選択する）と読み込めます。

## ドキュメント

[`Docs/Architecture.ja.md`](Docs/Architecture.ja.md) を参照してください。
