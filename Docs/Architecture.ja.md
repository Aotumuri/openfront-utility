# アーキテクチャ

[English](Architecture.md)

Vue 3 + Vite + TypeScript のシングルページアプリです。描画ロジックはすべて UI 非依存の `Src/Core` にあり（Vitest でテスト）、Vue コンポーネントはポインタ/キー入力をそこへ橋渡しするだけです。

## レイヤー構成

```mermaid
flowchart TD
  subgraph UI["Src/Components (Vue SFC)"]
    App --> ToolPanel
    App --> CanvasStage
    App --> DrawPanel
    App --> PartsPanel
    App --> PreviewPanel
    App --> GalleryPanel
    App --> ProjectsPanel
    App --> OutputPanel
    App --> Dialogs["Shortcut / Migration / About / ImageImport"]
  end
  subgraph State["Src/Composables"]
    UseEditor["UseEditor (ストア・履歴・URLハッシュ)"]
    UseSettings["UseSettings (言語・キー配置)"]
    UseActions["UseActions (ショートカット→アクション)"]
    UseParts["UseParts (parts shelf, localStorage)"]
    UsePartEditor["UsePartEditor (part editing mode)"]
    UseProjects["UseProjects (プロジェクトとバージョン, localStorage)"]
    UseCatalog["UseCatalog (cosmetics.json)"]
  end
  subgraph Core["Src/Core (純TS)"]
    Grid
    PatternCodec
    Stroke["StrokeSession"]
    Painter
    Symmetry
    Shapes
    Transforms
    PartLibrary
    ProjectLibrary
    TileFill
    History
    Keymap
    Cosmetics
    ImageConversion
    ToolSettings
  end
  UI --> State --> Core
  Stroke --> Painter --> Symmetry
  Stroke --> Shapes
  Stroke --> PartLibrary
  UseParts --> TileFill
  UseProjects --> ProjectLibrary
```

## 描画パイプライン

`dither` ツールはペンと同様に描きますが、`Painter.paintDithered` を通し、ユーザー定義の `DitherPattern`（`Core/Dither.ts`、`DitherEditor.vue` で編集、`localStorage` の `dither-pattern` に保存）がオンのセルだけを、対称・折返し適用後のキャンバス座標で判定して描きます。

すべてのツールは `Painter` 経由でセルを書き込み、タイル折返しと対称展開を一箇所で適用します。1回の操作は `StrokeSession` で、押下時にグリッドをスナップショットし、移動のたびにツール結果を再描画（別オーバーレイ不要のライブプレビュー）、離した時に1回分のUndoを記録します。

Drawタブには選択中のツールが参照する設定だけを表示します（例: ペンのピクセルパーフェクト、矩形・楕円・円の塗りつぶし、スタンプ・選択の上書き、ペン・消しゴム・直線のブラシサイズ）。ツールと設定の対応は `Core/ToolSettings.ts` にまとめ、`StrokeSession` と整合するようユニットテストしています。

### パーツ棚とスタンプ

`UseParts` は名前付きの `Part`（`PartLibrary` が `Clip` を 0/1 文字列にシリアライズ）を `localStorage`（`parts-shelf`）に保存します。パーツを使うとクリップボードブラシに設定されスタンプツールが有効になります。スタンプは `Painter` 経由で対称モード・タイルモードに従い、`StrokeSession` がドラッグ間隔（`stampSpacing`）と貼付ごとのランダム回転/反転（`randomOrient`、`orientClip`）を担当します。 `fillCanvasWithParts` は `TileFill` でキャンバス全体を敷き詰め（`repeat`・1つおきの `mirror`・Bに指定したパーツとの A/B `checker`）、Undo 1回分として記録します。

パーツの「キャンバスに配置」でスタンプツールが有効になり、キャンバス上の `StampHintBar` が置き方（クリック/ドラッグ）を案内し、回転・反転・終了を提供します。Esc（`edit.cancel`）は `stopPlacing` を呼びます。棚が空のときは3ステップの案内を表示します。

### パーツ編集モード

`UsePartEditor` はエディタのドキュメントをパーツに差し替えます。`captureSession` が柄のグリッド・Undo 履歴・クリップボード・スケールを退避し、`startDocument` がパーツ（または空のキャンバス）を新しい履歴で読み込みます。`editor.partMode` の間は柄専用タブを隠し、共有コードと URL 同期を止め、高さの上限をパーツの上限に引き上げます。`finishPartEdit` はキャンバスを共有のパーツ棚へ書き戻し（既存パーツの上書き、または新規追加）、`restoreSession` が柄をそのまま戻します。パーツはプロジェクトではなく棚に属するため、どのプロジェクトからも使えます。すでにパーツでスタンプした柄は、後でパーツを編集しても変わりません。

```mermaid
sequenceDiagram
  participant U as ユーザー
  participant C as CanvasStage
  participant S as StrokeSession
  participant P as Painter
  participant Y as Symmetry
  participant E as UseEditor
  U->>C: pointerdown
  C->>S: new StrokeSession(grid, options, cell)
  loop pointermove
    C->>S: update(cell)
    S->>P: paint(cell, value)
    P->>Y: expandSymmetry(mode, cell)
    Y-->>P: 鏡像・回転したセル
    P-->>S: グリッド更新
  end
  U->>C: pointerup
  C->>E: recordStroke(before)
```

### プロジェクトとバージョン

`UseProjects` は `Project` を `localStorage`（`projects`）に保存します。プロジェクトは名前と、古い順で空にならない `Version` スナップショットの一覧 `{ id, name, code, primary, secondary, createdAt }` で構成されます。`code` は URL ハッシュと同じ Base64 パターン文字列なので、サムネイルは `PatternThumb` を再利用でき、画像は保存しません。`ProjectLibrary` が純粋な操作（作成・バージョンの追加/名前変更/削除・検証・パース・マージ）を担い、コードや色が不正なエントリは破棄します。プロジェクトの最後の1バージョンは削除できません。`loadCode` はキャンバスを置き換えて Undo 履歴をリセットするため、エディタ外から呼ぶ操作（バージョンの復元、ギャラリーのパターンを開く、Output タブでのコード読み込み、URL ハッシュの編集）はすべて共通の `overwriteGuard`（`UseOverwriteGuard`、`UseProjects` で生成）を通ります。`hasUnsavedChanges` が真、つまりキャンバスに描画済みのセルがあり、現在のパターンと色がどの保存済みバージョンとも一致しない場合は、グローバルな `OverwriteDialog` で確認します。URL ハッシュからの読み込みを取り消すと、URL は現在のパターンに戻ります。対称モード・タイルモード・表示状態は保存しません。プロジェクトは JSON ファイルで書き出し/読み込みでき、読み込みでは既存の id をスキップします。

## データ形式

`PatternCodec` は OpenFront のパターン文字列（`[version=0][scale:3 | (w-2)下位5bit][(w-2)上位2bit | (h-2):6]` に続く行優先・LSB先頭のビットマップを URL セーフ Base64 化）を読み書きします。幅 2–129、高さ 2–65、スケール 0–7。

URL ハッシュ（旧バージョンと互換）: `#<code>?primary=#rrggbb&secondary=#rrggbb[&preview=1]`

## ショートカット

`Keymap.ts` がアクションと2つのプリセット（`classic` = v2以前の配置、`new`）を定義します。`UseSettings` がプリセットとアクション単位の上書きを保存します。旧 `localStorage` キー（`selected-tool`, `tool-density`）があり、プリセット未保存のユーザーには `MigrationDialog` を一度だけ表示します。

## プレビュー

`PreviewPanel` は 1セル `2^scale × ズーム` px でタイルを描画します（繰り返しタイル・OpenFront の実マップ上の領土表示(自陣を Canvas パターンで塗りつぶし)・3×3 継ぎ目チェック）。参考元 <https://brayflex.github.io/openfront-utility/> は About ダイアログ・プレビューパネル・README に明記しています。

### マップ・プレビューのデータ

`Scripts/FetchMaps.mjs` が、<https://github.com/openfrontio/OpenFrontIO/tree/main/resources/maps> から選んだマップの `map16x.bin`(縦横 1/4・1タイル1バイト: bit7=陸, bit6=海岸, bit0-4=標高)と国のスポーン位置を `Src/Data/Maps/` に取得します。データの著作権は OpenFront Inc. とコントリビューターに帰属し、CC BY-SA 4.0 で提供されています(帰属表示:「OpenFront」)。プレビューパネル・About ダイアログ・README に出典を明記しています。`Core/MapTerritory.ts` が OpenFront のサムネイルと同じ配色で地形を塗り、スポーン地点から幅優先探索で領土を広げます。`Composables/UseGameMaps.ts` がマップ×領土サイズごとの Canvas レイヤーをキャッシュします。領土サイズは選択式で、「小さい」「大きい」は上限付きの領土(隣国あり)を自陣周辺のウィンドウで表示し、「マップ全体」は全陸地を自陣にしてマップ全体をキャンバスに収めます。

## デプロイ

`pnpm build` は `dist/` に静的サイトを出力します（相対 `base`）。`.github/workflows/pages-deploy.yml` が pnpm でビルドし `gh-pages` ブランチへ公開します（`main` → ルート、`dev` → `/dev`）。

## オフラインモード

`vite-plugin-pwa`（Workbox `generateSW`、`registerType: "prompt"`）が、初回訪問時にハッシュ付きのマップ `.bin` を含む `dist/` 全体をプリキャッシュします。古いまま表示される問題は 3 層で防ぎます。

- ハッシュ付きアセットは cache-first で配信します。ファイル名が内容で変わるため、古い内容が返ることはありません。
- エントリの HTML（ナビゲーション要求）は network-first（3 秒でタイムアウト）で、オフライン時のみキャッシュを使います。オンラインなら常に最新ビルドを取得できます。
- `Src/Composables/UsePwaUpdate.ts` が Service Worker を登録し、1 時間ごと・タブが前面に戻るたびに新ビルドを確認します。取得が済むと `Src/Components/UpdateBanner.vue` が **更新** ボタンを表示します。自動リロードはしないため、編集中の内容は失われません。

```mermaid
sequenceDiagram
  participant Page
  participant SW as Service worker
  participant Net as Network
  Page->>SW: 登録（初回訪問）→ dist/ をプリキャッシュ
  Page->>Net: 次回訪問: index.html を取得（network-first）
  Net-->>SW: 新しい sw.js を検知 → install + プリキャッシュ
  SW-->>Page: needRefresh → UpdateBanner
  Page->>SW: 更新ボタン → skipWaiting → リロード
```

### brayflex さんの機能を参考に追加した編集補助

- `UseScratch` はドキュメントを使い捨てのコピーに差し替えます（パーツ編集と同じ `captureSession` / `startDocument` の仕組み）。`editor.scratchMode` の間は柄専用タブを隠し、URL 同期を止めます。採用すると本来のグリッドが置き換わり、Undo 1回分になります。
- `Core/Selection` はなげなわ選択（`MaskedSelection` = 外接矩形 + 任意のマスク）と、マスク対応の取り出し・消去・反転・切り抜きを実装します。`UseEditor` の選択操作はすべてこれを経由します。
- `Core/SelectionMove` は `getSymmetryMaps`（モードの対称群すべて）から対称移動を計画し、反対側の領域も選択範囲と一緒に動かします。
- `Painter.splitTargets` はブラシプレビューでカーソル位置のセルと、ミラー/ループ先のコピーを区別します。
- `Core/ColorFavorites` と `UseColorFavorites` はお気に入りのペアとマイパレットを localStorage に保存します。
- `Core/DevSnippet` が開発用コンソールのスニペットを作り、`Core/ImageConversion` は明るさ変換に `none` / `floyd-steinberg` / `ordered` のディザを提供します。
- `Core/BuildEnvironment` は実行中のコピーを分類します（`import.meta.env.DEV` なら `dev`、localhost・LAN・file 上の本番ビルドなら `local`、それ以外は `online`）。`EnvironmentBadge` がヘッダーに表示し、ビルドのコミットと時刻は Vite の `define`（`__BUILD_COMMIT__`、`__BUILD_TIME__`）で埋め込みます。
