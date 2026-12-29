<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/banner-dark.png">
  <img alt="Engle 英単語: 語源とつながりで、約 6,000 語を覚える、無料の学習サイト。記録は、ブラウザの中だけに残ります" src="docs/images/banner-light.png">
</picture>

**Engle 英単語**は、英単語と文法を、語源・例文・会話とつなげて覚える、無料の学習サイトです。

**サイト: https://maco165.github.io/english-vocab-app/**

登録は要りません。学習の記録は、お使いのブラウザの中だけに残ります。

## できること

- **単語**: 約 6,000 語を、例文・発音・語源・つまずきやすい点と一緒に覚える。英検・TOEIC・TOEFL・学校の目安で絞れる。学校・TOEIC・TOEFL に共通の約 2,600 語だけを、先に覚えることもできる
- **意味のつながり**: 中心のイメージから意味が広がる図と、似た語の意味合いの違いを見る。全部の語を「意味の地図」でたどれる
- **復習**: 正解するたびに、次に出る日が 1・3・7・14・30 日後と延び、問題の形も変わる
- **学ぶ理由**: 「技術の文書を読む」「試験」「海外の人と話す」「憧れ」から選ぶと、先に出る単語と文法が変わる
- **文法**: 58 項目を、学ぶ順番の地図で進める。例文を部品に分け、分からない所は前の文法に戻る
- **読む・話す**: 短い文章 44 本と会話 58 本。読み上げの速さを選んで聞き、AI と役を分けて話す練習へ進む
- **発音**: 取り違えやすい 5 組の音を、口の図を見て、聞き分ける
- **読み物**: 何語覚えればよいか、日本とほかの国の差、何とつなげると覚えやすいかを、研究の数字とグラフで読む。世界地図の国を押すと、話されている言語と、英語を話す人の割合が出る。つづりや文法の「なぜ」に答えるガイドもある

<table>
  <tr>
    <td width="33%"><img alt="ホーム: 今日の復習と新しい単語の数、今日のタネ" src="docs/images/home-phone.png"></td>
    <td width="33%"><img alt="単語: run の中心のイメージから、走る・経営する・流れる・動くへ広がる図と、似た語の意味合いの違い" src="docs/images/word-phone.png"></td>
    <td width="33%"><img alt="会話: 3 人の会話と、読み上げの速さのボタン" src="docs/images/talk-phone.png"></td>
  </tr>
  <tr>
    <td>ホーム</td>
    <td>単語の意味の広がり</td>
    <td>会話の練習</td>
  </tr>
  <tr>
    <td width="33%"><img alt="文法の地図: 学ぶ順番と、例文を部品に分けた図" src="docs/images/grammar-phone.png"></td>
    <td width="33%"><img alt="音の聞き分け: L と R の、舌の位置の図" src="docs/images/sounds-phone.png"></td>
    <td width="33%"><img alt="国の差と共通点: 英語に触れる量と、中学生の英語の力のグラフ" src="docs/images/countries-phone.png"></td>
  </tr>
  <tr>
    <td>文法の地図</td>
    <td>音の聞き分け</td>
    <td>日本とほかの国の差</td>
  </tr>
</table>

<img alt="PC で開いた読み物: 単語を何とつなげると覚えやすいかを、研究の数字の棒グラフで比べている" src="docs/images/connect-pc.png">

## 開発

React と Vite で作り、GitHub Pages で配っています。単語と文法のデータは `data/` の CSV です。

```bash
npm ci
npm run dev    # 手元で開く (Node 22.13 以上)
npm test       # テスト
npm run build  # 組み立て
```

くわしい作りとデータの直し方は [docs/design.md](docs/design.md) にあります。誤りを見つけたら [Issue](https://github.com/maco165/english-vocab-app/issues) で教えてください。

## ライセンス

[MIT](LICENSE)。ただし、公開の語彙リストから作った `data/lists.csv` と `data/units.csv`（[出典](data/LICENSE-lists.md)）と、Wiktionary をもとにした語源と発音記号のファイル（[出典](data/LICENSE-wiktionary.md)）は CC BY-SA 4.0 です。世界地図の言語のデータは、Unicode CLDR と Natural Earth から作りました（[出典](data/LICENSE-world.md)）。`public/audio/` の音声は、[Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)（Apache License 2.0）で合成しました。

試験の分類は、公開の語彙リストから推した目安です。このサイトは、英検・TOEIC・TOEFL を実施する団体とは関係ありません。
