# Mermaid Copy for ChatGPT

ChatGPTのWeb版で回答をコピーするとき、または図を含む範囲を選んでコピーするときに、Mermaid図をMarkdownに整形します。元コードやSVGが使えない場合、接続関係を推定することがあります。

[拡張機能のZIPをダウンロード](https://shimaf4979.github.io/mermaid-cleaner/Mermaid-Copy.zip)

1. ZIPを展開し、Mermaid-Copyフォルダを保存します。
2. Braveでは `brave://extensions`、Chromeでは `chrome://extensions` を開き、デベロッパーモードを有効にします。
3. 「パッケージ化されていない拡張機能を読み込む」で、manifest.jsonがあるフォルダを選びます。
4. すでに開いていたChatGPTのページを再読み込みします。

## ツールバーでの切り替え

拡張機能メニューで Mermaid Copy for ChatGPT を固定し、アイコンをクリックして切り替えます。緑は自動整形オン、グレーの斜線はオフです。設定はブラウザのプロファイルごとに保存されます。

## 開発

リポジトリのルートで `python3 extension/build.py` を実行すると、サイトの index.html に含まれる変換処理とTurndownから content.js を再生成できます。拡張は同梱したコードを使い、外部に会話を送信しません。サイト更新後に拡張も更新するには、再生成したファイルを配布し、拡張機能の管理画面から再読み込みします。
