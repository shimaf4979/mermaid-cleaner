# Mermaid 整形のブラウザテスト

Chrome と Node.js のある環境でこのディレクトリから実行します。

```sh
npm install --no-save playwright-core
node suite.cjs
node extra.cjs
node picker.cjs
```

| テスト | 入力 | 検証内容 |
| --- | --- | --- |
| suite | 27例 × 9形式 | 元コードの一致、SVG描画、削除後の本文 |
| suite | 矢印16例 × CSS 4形式 | 方向、接続先やラベル、描画、削除 |
| suite | SVG 12例 | 始点・終点と辺のラベル、描画、削除 |
| suite | ラベルのみ12例 | 復元不完全の検出、文字保持、削除 |
| extra | SVGから文字を抽出した27例 | 復元不完全の検出、文字保持、削除 |
| picker | 使用例44件 | 選択後のプレビューと削除結果 |
