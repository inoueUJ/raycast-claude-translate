# Raycast の翻訳

選んだ文章を Claude で翻訳する Raycast 拡張機能\
日本語は英語に、それ以外は日本語に訳します。\
個人開発「Claude の毎月もらえる $100 を使い切りたい」シリーズのひとつ


## 使い方

1. 訳したい文章を選択する
2. ホットキーを押す（自分は control + T にしています）
3. Raycast に訳が出る

訳が出たら、次のキーが使えます。

| キー | 動作 |
| --- | --- |
| return | 訳をコピー |
| command + return | 訳を貼り付ける（選んでいた文章と置き換わる） |
| command + shift + C | 原文をコピー |

文章を選んでいないと「テキストが見つかりません」と出ます。コピーしただけでは訳しません。

選んだ文章は Anthropic の Claude API に送られます。


## インストール

Node.js が必要です。
```bash
npm install
npm run dev
```

`npm run dev` を一度実行すると、Raycast に取り込まれます。取り込まれたら control + C で止めて大丈夫です。止めても Raycast には残ります。

コードを変えたときは、もう一度 `npm run dev` を実行してください。\
最初に実行したとき、API キーを聞かれます。Claude Console で発行したキー（`sk-ant-...`）を入れてください。\
ホットキーは、Raycast の設定 → Extensions → Translate Selection で決められます。


## 設定

Raycast の設定 → Extensions → Claude Tools で変えられます。

| 項目 | 内容 |
| --- | --- |
| Anthropic API Key | API キー |
| Model | 使うモデル（初期値は `claude-haiku-5-5`） |


## 料金

Claude API の従量課金です。Raycast の有料プランはいりません。\
Haiku 5.5 なら、1,000 字くらいの翻訳 1 回で 0.1 円ほどです（目安）。$100 を使い切るには 10 万回以上訳すことになります。