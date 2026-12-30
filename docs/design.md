# Engle 英単語 の設計

開発のための説明です。使い方は [README](../README.md) にあります。作りを変えたら、同じ PR でここも直します。

- [全体の作り](#全体の作り)
- [画面ごとの動き](#画面ごとの動き)
- [画面の移り方](#画面の移り方)
- [部品のつながり](#部品のつながり)
- [フォルダーの一覧](#フォルダーの一覧)
- [データ](#データ) / [単語データの直し方](#単語データの直し方)
- [ガイドの作り方](#ガイドの作り方) / [グラフの決まり](#グラフの決まり)
- [見た目と画面の幅](#見た目と画面の幅)
- [ビルドと公開](#ビルドと公開) / [README の絵の作り直し方](#readme-の絵の作り直し方)

## 全体の作り

サーバーを持たない静的なアプリです。GitHub Pages が配る HTML・JS・CSS がブラウザの中だけで動き、単語と文法のデータは JS に同梱されています。回答の記録はブラウザの localStorage に保存するので、外部との通信はページの読み込みだけです。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="architecture-dark.png">
  <img src="architecture.png" alt="構成図: 利用者がブラウザの React アプリを操作し、正誤を localStorage に保存する。main への push で GitHub Actions が Vite でビルドし、GitHub Pages に公開する">
</picture>

図の元は [`architecture.html`](architecture.html) です（stack-diagram で作成）。

| 項目 | 技術 |
|------|------|
| フレームワーク | React 19 |
| ビルドツール | Vite 7 |
| スタイル | CSS（CSS カスタムプロパティによるデザイントークン） |
| データ保存 | localStorage |
| 単語データ | `data/*.csv`（例文・日本語訳付き）。ビルド時に SQLite で検査し、JSON にして同梱する（[単語データの直し方](#単語データの直し方)） |
| 文法データ | `data/grammar*.csv`。単語と同じ検査を通す |
| API | 不使用（サーバーに何も送らない） |

## 画面ごとの動き

### ホーム
- 続けている人には、今日の分・今日のタネ・練習の入口だけを出す
- 一度も答えていない人には、英語の成り立ち・学ぶ理由・今日の分・練習の入口・思い出す練習の効果・読み物の順に出す

### どこで詰まっているかを見つける
- 英文に合う絵を選ぶ 3 問。絵はよくある読み違いから作ってあり、選んだ絵から詰まった所の目安が分かる
- 読み違えると、自分の選んだ絵から正しい絵へ変わる解説が、最後まで自動で流れる
- はじめての人のホームと「英語の歴史」から始める。前に見つけた結果は、「進み具合」に出す

### 英語の成り立ちと、調べて分かったこと
- はじめての人のホームで、英語がどこから来たかを地図で見せる
- 「単語は、思い出すほど残る。」では、研究の結果と、その場で試せる 1 問を並べる
- 「英語の歴史」（`/history/`）と「調べて分かったこと」（`/research/`）は、URL を持つ静的なページ

### 今日の分
- 復習の時期が来た単語と、新しい単語を、1 日の量に収めて出す
- 覚える語を、ホームでそのまま切り替えられる。試験・学校・分野の目安のほか、「共通の土台」（学校・TOEIC・TOEFL のどれにも入る 2,581 語）だけに絞れる。変わるのは新しい単語だけで、もう始めた語の復習は続く
- 新しい単語は、意味の広がり・例文・仲間・語源を見てからクイズで確かめる。英語を隠して、日本語から言ってみることもできる
- 1 日に出す語の上限は、新しい単語の目標の 8 倍（`srs.js` の `DAY_LIMIT`）。復習が溜まった日は、新しい単語を自動で減らす。3 倍だと復習だけで埋まり、10 語の目標で平均 3.8 語しか進まなかった
- 設定には、慣れたころの 1 日の問題数と、目標の語を始め終わるまでの日数の見込みを出す。同じ間隔と上限で 1 語ずつ進めて数えるので（`srs.js` の `forecast`）、決まりを変えれば見込みも変わる

### 自由練習
- 学んだ語・目標の語・全部の語から選び、30 問・100 問か好きな数を、4 択で解く
- まだ学び始めていない語は、解いても復習の予定に入れず、今日の分の量にも数えない。入れると、100 問解いただけで新しい単語が何日も出なくなる。学び始めた語は、間違えると復習に戻る
- 終了時の結果画面から、間違えた問題だけをその場で復習できる

### 復習
- 間違えたままの単語と、復習の時期が来た単語を出題
- 正解するたびに次は 1・3・7・14・30 日後と間が空き、出題の形も「英→日」「日→英」「例文の穴埋め」「音を聞いて意味を選ぶ」「似た語から、意味合いで選ぶ」と変わる
- 文法も、例文を 3 つ並べられた項目が、同じ間隔で復習に出る（1 度に 5 項目まで）

### 学ぶ理由と、進み具合
- 学び方の枠組みは「なぜ → どこで詰まる → 何から → どう練習 → 本物で試す」。サイトの機能をこの順につなぐ
- 理由は 4 つ。読むため（技術の文書やログ・試験）と、話すため（海外の人と話す・話せる人への憧れ）
- 選んだ理由で、最初に出す単語、先にやる文法、復習の向きが変わる。話すためなら、3 日後からの復習が「日→英」になり、選ぶ前に声に出して言う
- 「学習のタネ」を 1 日 1 つ、ホームに出す（理由ごとに 30 個。試したものを記録する）。短い英文と読み方、実際の英語で試すことの組
- 理由を選び直す所は設定、タネを出す所はホームの 1 か所ずつにする
- **進み具合**（`?page=progress`）: ホームの「今日の分」から開く。枠組みの 5 つの段を 1 行ずつ、いまの状態と並べ、押した段を下に開く。まだ 1 語も始めていない人には、次にやる段を開いておく
- 段の下に、単語・文法・会話・読む・聞き分けの進みを並べる。押すとその画面へ移る。続けて、覚え具合（次に出るまでの日数）ごとの語の数、学び始めた語の積み上げ、次の目安までの残り、正解の数と割合を見せる
- 間違えた単語は、間違いの多い順に 1 語 1 行で並べ、押すと単語の画面へ移る。和訳の入った大きいデータが要るのはここだけなので、ほかを描いたあとに読み込む
- 枠組みと根拠は `/approach/` でも読める。中身は `src/data/paths.js` の 1 か所で直す

### 学ぶ前の読み物
- `/overlap/`: 学校・英検・TOEIC・TOEFL の単語の重なりと、実際の会話・ニュースがどこに当たるか。重点的にやる文法と、学び方の比較。「この語だけを覚える」で、目標を「共通の土台」にしてホームへ移る
- `/how-many-words/`: 何語覚えると、会話・ニュース・論文の何割が分かるか（実際の英文を数えた値）と、みんなが実際に何語知っているか
- `/countries/`: 日本とほかの国の差（授業の時間・習う語の数・言葉の遠さ・教室の外で触れる量）と、共通点。比べてはいけない数字も理由つきで書く
- `/world-map/`: 世界のことば地図。画面いっぱいの地図で国を押すと、話されている言語の割合と、英語を話す人の割合が出る。地図の色は、おもな言語と、英語の普及率で切り替えられる（[作り](#世界のことば地図)）
- `/connect/`: 単語を何とつなげると覚えやすいか。8 つのつなげ方の効き目と、逆効果になるつなげ方
- `/japanese-learners/`: 日本人がつまずきやすい所を、6 つの言語の語順と並べて見せる
- `/pronunciation/`: 発音の進め方を、論文をもとに順番で説明する。アプリの「音の聞き分け」（`?page=sounds`）で、合成した 4 人の声のうち、2 語の違いがはっきり聞こえる声（組ごとに 2〜4 人）を使って練習できる。組ごとの、これまでの最高点を残す。音声は外へ送らない。5 組の音は、舌と唇の位置を横から見た図で見せる
- `/imagery/`: 前置詞の中心のイメージと、絵・由来・身ぶりの使い分け

### 読む練習・会話の練習
- 読む練習（`?page=read`）: 学ぶ理由ごとに短い文章を 10〜12 本。文を押すと訳と手がかりが出て、文法の分解までさかのぼれる
- 会話の練習（`?page=talk`）: 文法 58 項目に 1 つずつの日常会話。読む・聞く・「なんと言っている？」「どう訳せる？」の問題のあと、役と進め方を書いた文を渡して AI と話す
- 文を押すと、訳と手がかりのほかに、その文の言い方と単語が、その文での意味で出る。`Excuse me` のように分けると意味が変わる言い方は、1 つのかたまりで見せる。押すと、発音・語源・中の語が出る（[決まり](#文の言い方と単語)）
- 文字を隠して、耳だけで聞くこともできる。読み上げの速さ（0.6 倍・0.8 倍・ふつう・1.2 倍）を選べて、ほかの画面の「聞く」にも効く
- 文章は `src/data/readings/`、会話は `src/data/conversations.json`、文の中の言い方と意味は `src/data/linePhrases.json`

### 「聞く」の音声
- 「聞く」で鳴る英文（単語・例文・文法・会話・文章・聞き分け）は、どれも前もって合成した音声（`public/audio/`）を鳴らす。どの端末でも同じ声になる。画面を開いたときには読み込まず、押したときに 1 本だけ読み込む
- 鳴らす英文の一覧は `scripts/audio-list.mjs` が作る。音声の無い文や、もう使わない音声があると、テストが落ちる
- 英文を直したら、変わった文だけを作り直す: `node scripts/audio-list.mjs | python scripts/make-audio.py <モデルのフォルダー>`。要る道具は `scripts/audio-requirements.txt` と `make-audio.py` の頭に書いてある
- 単語 1 つは、画面に出す発音記号のとおりに読む。文は、品詞を見て読み分ける道具（misaki）で読む。日付・時刻・記号の読み方の直しは `make-audio.py` の `SPOKEN` に、まちがえる語（`I read books.` の read など）の読みは `scripts/audio-readings.json` に書く
- 合成のモデルは短い文が苦手で、単語 1 つだけを言わせると、cup が cap に聞こえることがある。単語と、文でない言い方（at all など）は、「The word is:」に続けて言わせて、間の無音で切り、後ろだけを使う
- できた音声は、音声認識に聞かせて確かめる。別の語に聞こえたものは、作り方（声の調子の行、続けて言わせる文）を替えて作り直し、はっきり聞こえた作り方を `scripts/audio-takes.json` に書く
- 会話・文章・聞き分けの音声は、単語・例文・文法の音声より前に、単語も 1 語だけで言わせて作ったもの。消して走らせると、今の作り方で作り直す
- 聞き分けの組を変えたら、相手の語と聞き分けられるかを確かめ、まぎらわしい組は、作り方を `audio-takes.json` で組ごとに選び直す。それでも違いがはっきりしない声は、`src/data/sounds.js` の `UNCLEAR` に書くと、その組で使わない
- つながらないなどで音声を読み込めないときだけ、端末の読み上げで鳴らす。端末の声は、端末によって違う。Mac と iPhone は、わざとおかしくした声（Albert・Bells など）も英語の声として返すので、並びの先頭を使わず、話す人ごとに決めた名前の声から選ぶ。文を外へ送って作る声（Chrome の Google など）は、ほかに英語の声が無いときだけ使う（`src/utils/deviceVoice.js`）

### AI に聞く
- 単語・文法・解説・静的なページから、質問の文を入れた状態で Claude か ChatGPT を新しいタブで開く。サイトからは何も送らない

### 単語一覧
- 1 語 1 行で並べ、押した語だけ下に開く（もう一度押すまで開いたまま）。語そのものを打ったときと、1 語だけ見つかったとき、ほかの画面から語を押して来たときは、その語を開いて出す
- **意味の広がり**: いくつもの意味を、中心のイメージから枝を伸ばす図で見せる（run は「止まらずに動き続ける」から、走る・経営する・流れるへ）。もとが別の語なら、枝でつながずにそう書く
- **意味の仲間**: 似た語を 1 つの囲みに並べ、その語だけの意味合いを 1 行ずつ書く。程度で並ぶ語は、上から下への順にする。似た語の無い語も、同じ場面や同じ種類の仲間につなぐ
- **意味の地図**（`?page=map`）: 全部の語を、分野と仲間でまとめて見せる。分野ごとの正解した語の数と、あと 1〜2 語でそろう仲間も出す。語を押して一覧へ移っても、「意味の地図」に戻れば同じ仲間から続けられる
- 品詞・発音記号 (品詞で読みが変わる語は、品詞ごと)・例文・語源・日本人がつまずきやすい点・反対の意味・もとが同じ語・つづりが似た語
- 語源は、もとの意味と、同じ語根の語を見せる。中に知っている語か、意味のはっきりした部品が残る語だけ、組み立ての図にする（collection は collect ＋ -ion）。[分け方の決まり](#語源の図の分け方)
- 英検・TOEIC・TOEFL・学校段階の目安で絞り込み。仲間の単語を押すとその語へ移る

### 文法一覧
- 「小学校」「中学校まで」「高校まで」の 3 つのゴールと、いま何項目できたかを出す。範囲は学習指導要領、英検の級は公式の推奨目安に合わせる
- 練習は 5 つの工程（気づく → 形を選ぶ → 並べる → 間違いを直す → 自分で言う）。復習も、進むほど後ろの工程から出る。問題は `src/data/grammarTasks.json`
- 例文を 3 つとも正しい語順に並べられた項目を「できた」と数え、次の項目へ案内する
- 58 項目を、何をするための文法かで 7 つに整理（骨組み・いつ・気持ち・名詞・動詞・つなぐ・見せ方）
- **学ぶ順番の地図**: 学校段階ごとに上から下へ並べ、先に分かっていると楽な文法を線でつなぐ。できた項目は色が変わる
- **例文の分解**: 例文を部品に分け、どこでどの文法が使われているかを見せる。分からない部品を押すと地図の上で前の文法へ戻り、分かったら先へ進める
- 「会話で多い」「ニュースで多い」で、実際の英文によく出る文法を目立たせる
- 同じ中身を `/grammar-map/` に 1 ページで載せる
- 各項目に説明・構文パターン・例文3つ付き
- 7 つの分類・学校段階（学習指導要領）のフィルターと検索機能
- アコーディオン形式で開閉表示

### 読み物の目次と、背景のガイド
- 目次（`/guide/`）に、学ぶ前の読み物 11 本と、英語の歴史、背景のガイド 9 章を並べる
- ガイドは、英語の歴史と、単語・文法の背景を説明する。言語学の本と各国の公式文書を出典にし、主張にページ番号を付ける
- 章は、身近な疑問から入り、節ごとに図を見せ、最後に確かめる問題を出す。出典は小さな番号で示し、章の終わりにまとめる
- 国ごとの教え方を比べる章では、文法を習う学年と、英語の授業の時間を、6 か国で並べる
- 章から単語・文法へ、単語・文法から章へ移れる

### 設定
- 新しい単語を始める段階、1 日の新しい単語の数、週に学ぶ日数、目標の試験・学校、受験日
- 学ぶ予定をカレンダーに入れる .ics の書き出し
- 画面の色（ライト・ダーク・端末に合わせる）
- 記録の書き出し・読み込み（JSON）・消去

### Q&A
- アプリの使い方の質問 9 つと答え。設定の画面から開く
- 質問を押すと答えが開く。語数などは軽い一覧から出し、大きい単語データは読まない

## 画面の移り方

メニューは「ホーム・練習・単語・文法・読み物」の 5 つです。名前と行き先は `src/data/menu.js` にあり、アプリと静的なページの両方がここから作ります。幅が 840px 以上ではヘッダーの中に、839px 以下では画面の下に固定したタブとして並びます。

- 「練習」は会話の一覧を開く。上の切り替えで、読む・聞き分け・復習・自由練習へ移れる。1 本を読んでいる間と出題中は、切り替えを出さない
- 「読み物」は静的なページ（`/guide/`）を開く
- 進み具合はホームの「今日の分」から、Q&A は設定の画面から開く

図には、メニューと切り替えのほかの、おもな移り方だけを矢印で描いています。

```mermaid
stateDiagram-v2
  direction LR
  state "ホーム (Quiz)" as quiz
  state "進み具合 (Progress)" as progress
  state "3 問で見つける (Find)" as find
  state "練習" as practice {
    state "会話 (Talk)" as talk
    state "読む (Read)" as read
    state "聞き分け (Sounds)" as sounds
    state "復習 (Review)" as review
    state "自由練習 (FreePractice)" as free
  }
  state "単語一覧・意味の地図 (WordList)" as words
  state "文法 (GrammarList)" as grammar
  state "設定 (Settings)" as settings
  state "Q&A (QA)" as qa
  state "読み物の /overlap/（静的なページ）" as overlap
  [*] --> quiz: 起動時
  overlap --> quiz: 「この語だけを覚える」
  quiz --> find: 「まず 3 問やってみる」
  quiz --> progress: 「進み具合」・学ぶ理由を選ぶ
  quiz --> talk: 「会話の練習」
  quiz --> read: 「読む練習」
  quiz --> sounds: 「音の聞き分け」
  quiz --> words: 「意味の地図」
  quiz --> settings: 「理由を変える」
  find --> grammar: 詰まった文法へ
  grammar --> talk: 「この文法を使う会話へ」
  talk --> grammar: 「並べて確かめる」
  settings --> progress: 「進み具合」
  progress --> review: 「復習の N 語へ」
  progress --> words: 間違えた単語へ
  settings --> qa: 「使い方と出典」
```

どの画面も URL と、ブラウザーのタブに出す題を持ちます（`utils/route.js`）。`?page=words`・`?page=map`・`?word=demand`・`?grammar=13`・`?talk=2`・`?read=tech-03` のように、読み物からも直接開けます。前の名前の `?page=path`（あなたの道すじ）と `?page=stats`（学習統計）は、進み具合を開きます。`?goal=core` は、単語の目標を変えてホームを開きます（`main.jsx`。読み込み直しても変え直さないように、URL からは消します）。「戻る」のために、履歴は次のように扱います（`utils/history.js`）。

| すること | 履歴 |
|---|---|
| 別の画面へ移る | 1 つ足す |
| 語から語へ、意味の地図の分野へ、文法の地図から一覧へ移る | 1 つ足す。元の所の検索の語や、開いていた項目も残る |
| 検索・絞り込み・見せ方を変える | 足さない。いまの所に状態だけを書く。再読み込みしても同じ状態で開く |
| 出題を始める | 1 つ足す。途中で「戻る」を押すと、始めた画面に戻る。出題の続きは残らないので、ほかの画面へ移るときは置き換える |

画面は、移るたびに最新の記録から作り直します（`App.jsx` の `n` を `key` に渡す）。

今日の分と自由練習の出題は、次の順に状態が移ります。`QuizSession.jsx` の `phase` と、`QuizEnd.jsx` の `reviewMode` で管理しています。1 問ごとの出題と採点は `Question.jsx` が受け持ちます。

```mermaid
stateDiagram-v2
  state "始める画面（ホーム・自由練習）" as home
  state "新しい単語を見る (phase=study)" as study
  state "出題 (phase=playing)" as ask
  state "結果 (phase=end)" as result
  state "間違えた問題の復習 (reviewMode)" as again
  state "復習完了" as done
  [*] --> home
  home --> study: 今日の分（新しい単語がある）
  home --> ask: 今日の分（復習だけ）・自由練習
  study --> ask: クイズへ
  ask --> ask: 次の問題へ
  ask --> result: 最後の問題
  result --> again: 間違えた問題を復習
  again --> again: 未正解の語が残る
  again --> done: 全部正解した
  result --> home
  done --> home
```

## 部品のつながり

実線は描画の親子、太い線は開いたときに読み込む部品（`React.lazy`）、点線はデータと保存処理の参照です。アイコン（`icons.jsx`）はほぼすべての画面が使うので省いています。

```mermaid
flowchart TD
  main["main.jsx"] --> App["App.jsx<br/>ヘッダー・メニュー・いまの画面"]
  App -.-> history[["utils/history.js・route.js<br/>URL と「戻る」"]]
  App ==> Quiz["Quiz.jsx"]
  App ==> Progress["Progress.jsx<br/>進み具合"]
  App ==> Review["Review.jsx"]
  App ==> WordList["WordList.jsx"]
  App ==> GrammarList["GrammarList.jsx"]
  App ==> Settings["Settings.jsx"]
  App ==> Read["Read.jsx<br/>読む練習"]
  App ==> Talk["Talk.jsx<br/>会話の練習"]
  App ==> Sounds["Sounds.jsx<br/>音の聞き分け"]
  App ==> Free["FreePractice.jsx<br/>自由練習"]
  Read --> Reader["Reader.jsx<br/>文を読む・聞く"]
  Talk --> Reader
  Reader -.-> speak[["utils/speak.js"]]
  Sounds -.-> speak
  App ==> QA["QA.jsx"]
  Quiz --> Today["Today.jsx<br/>今日の分"]
  Today --> Select["ExamSelect.jsx<br/>覚える語を選ぶ欄"]
  WordList --> Select
  Quiz ==> Session["QuizSession.jsx<br/>出題から結果まで"]
  Free ==> Session
  Session --> New["NewWords.jsx<br/>新しい単語"]
  Session --> Question["Question.jsx<br/>1 問の出題と採点"]
  Session --> QuizEnd["QuizEnd.jsx<br/>結果と復習"]
  Review --> Question
  QuizEnd --> Question
  Question --> Result["Result.jsx<br/>正誤と例文"]
  Result --> Facts["WordFacts.jsx<br/>札・語源・反対の意味"]
  New --> Facts
  WordList --> Facts
  Result --> Meaning["Meaning.jsx<br/>意味の広がりと仲間"]
  New --> Meaning
  WordList --> Meaning
  WordList --> Map["MeaningMap.jsx<br/>意味の地図"]
  Map --> Meaning
  QuizEnd --> Score["Score.jsx<br/>正解の数と割合"]
  Progress --> Score
  Progress --> Graphs["WordGraphs.jsx<br/>単語のグラフ"]
  Progress ==> Mistakes["Mistakes.jsx<br/>間違えた単語"]
  Question -.-> storage[["utils/storage.js"]]
  Today -.-> srs[["utils/srs.js"]]
  Review -.-> srs
  Progress -.-> srs
  Free -.-> srs
  Settings -.-> srs
  Settings -.-> storage
```

## フォルダーの一覧

```
english-vocab-app/
├── index.html               # HTMLエントリーポイント
├── package.json
├── vite.config.js
├── data/                     # 単語と、世界のことば地図のデータの正本
│   ├── words.csv             # 単語
│   ├── senses.csv            # 意味・例文（1 行に 1 つの意味）
│   ├── cores.csv             # いくつもの意味を持つ語の、中心のイメージ
│   ├── word_groups.csv       # 意味の仲間（分野・種類・題）
│   ├── group_words.csv       # 仲間の語と、その中での意味合い
│   ├── aliases.csv           # 使うのをやめた id の読み替え
│   ├── links.csv             # 類義語・反意語・派生語・綴りの似た語
│   ├── lists.csv             # 公開の語彙リストでのレベルと順位
│   ├── units.csv             # 10 語までの単元
│   ├── grammar.csv           # 文法と、学習指導要領での学校段階
│   ├── grammar_examples.csv  # 文法の例文
│   ├── grammar_needs.csv     # 先に要る文法と、その理由
│   ├── grammar_parts.csv     # 例文の分解（部品ごとに使っている文法と役目）
│   ├── etymology.csv         # 語源（英語に入るまでの道筋、もとの意味）
│   ├── parts.csv             # 語の部品（接頭辞・語根・接尾辞）と意味
│   ├── word_parts.csv        # どの語がどの部品でできているか
│   ├── word_splits.csv       # 語源の図で、決まりどおりに分けると合わない語の直し
│   ├── pronunciations.csv    # 発音記号
│   ├── tips.csv              # 日本人がつまずきやすい点
│   ├── path_words.csv        # 学ぶ理由ごとに先に出す単語と、その分野での意味
│   ├── languages.csv         # 地図: 言語の名前
│   ├── countries.csv         # 地図: 国と地域の名前・人口・おもな言語・名札を置く所
│   ├── country_languages.csv # 地図: 国ごとの、話されている言語の割合（推計）と、公用語の印
│   ├── country_english.csv   # 地図: 英語を話す人の割合の、調査の値
│   ├── country_spoken.csv    # 地図: 英語のほかの言語の割合の、調査の値
│   ├── language_surveys.csv  # 地図: その調査の名前・年・対象・URL
│   ├── world_languages.csv   # 地図: 世界で話す人の数
│   ├── LICENSE-wiktionary.md # 語源と発音記号の出典とライセンス
│   ├── LICENSE-lists.md      # 語彙リストの出典とライセンス
│   ├── LICENSE-world.md      # 地図の言語と国の形の出典とライセンス
│   └── schema.sql            # 表の決まり（重複・空欄・参照切れを止める）
├── docs/                     # 設計（design.md）、構成図、README の絵（images/）
├── guide/                    # ガイドの本文（Markdown）、出典（sources.json）、章のトップの絵（art/）
├── pages/                    # 「英語の歴史」と「調べて分かったこと」の本文、ホームと共通の地図（europe-map.html）
├── public/maps/              # 地図（Natural Earth から作成）。world.json は、世界のことば地図の国の形
├── public/audio/             # 「聞く」の音声（合成）。ファイル名は、声と英文から決まる鍵
├── scripts/
│   ├── build-guide.mjs       # 読み物の静的なページと目次、sitemap.xml を作る
│   ├── world-page.mjs        # 世界のことば地図のページを組み立てる
│   ├── world-page.test.mjs   # 地図の形・数字の印・検索を確かめる
│   ├── assign-countries.mjs  # 国・言語・国の形を取り、地図のデータを作り直す
│   ├── blocks.mjs            # ガイドの本文に書く、図・答え・問題
│   ├── reading-cards.mjs     # 目次に並べる、章でない読み物の題と小さな絵
│   ├── build-guide.test.mjs  # 出典やリンクの抜けで止まることを確かめる
│   ├── charts.mjs            # 静的なページのグラフ（棒・帯・目盛り・折れ線・散らばり）
│   ├── figures.mjs           # ガイドの本文に入る図（`{図 名前}`）
│   ├── build-data.mjs        # CSV を検査して JSON を作る
│   ├── word-split.mjs        # 語源の図で、語をどこで分けるかを決める
│   ├── assign-lists.mjs      # 語彙リストを取り、lists.csv を作り直す
│   ├── assign-units.mjs      # まだ単元の無い語を units.csv に足す
│   ├── build-data.test.mjs   # 壊したデータで検査が落ちることを確かめる
│   ├── count-overlap.py      # 語彙リストの重なりと、文法が実際の英文に出る割合を数える
│   ├── count-coverage.py     # 段階ごとの語で、実際の英文の何割が分かるかを数える
│   ├── audio-list.mjs        # 「聞く」で鳴らす英文の一覧
│   ├── make-audio.py         # 音声を作る（Kokoro-82M）
│   ├── audio-requirements.txt # make-audio.py が使う道具
│   ├── audio-readings.json   # まちがえて読まれる語の、正しい読み
│   ├── audio-takes.json      # まぎらわしい組と短い文の、選んだ作り方
│   ├── render-og.cjs         # ガイドの章の共有用の画像を作る（playwright が要る）
│   ├── render-readme.cjs     # README の看板と画面の写真を作る（playwright が要る）
│   ├── count-path-words.py   # 技術の文書・ログ・会話に、収録語がどれだけ出るかを数える
│   ├── count-gum.py          # 会話とニュースの違いを、公開コーパスで数える
│   └── csv.mjs               # CSV の読み書き
└── src/
    ├── main.jsx              # Reactエントリーポイント
    ├── App.jsx               # ヘッダーとメニュー、画面の切り替え
    ├── App.css               # ヘッダー・メニュー・レイアウト
    ├── index.css             # グローバルリセット・共通部品
    ├── tokens.css            # 色・字体・形の定義（アプリとガイドで共通）
    ├── story.css             # ホームと読み物で共通の見た目（地図・2 枚組のカード）
    ├── charts.css            # グラフの見た目（静的なページと進み具合で共通）
    ├── mouth.css             # 横から見た口の図の見た目
    ├── core-image.css        # 前置詞の中心のイメージの図の見た目
    ├── guide/guide.css       # 静的なページの共通の見た目
    ├── guide/chapter.css     # ガイドの章の、図・答え・問題の見た目
    ├── guide/pages.css       # 章でない読み物の見た目
    ├── guide/readings.css    # 読み物の目次の見た目
    ├── world/                # 世界のことば地図（map.js が地図と操作、shapes.js が国の形、text.js が文と欄、world.css が見た目）
    ├── data/
    │   ├── menu.js           # メニューと「練習」の切り替えの名前（アプリと静的なページで共通）
    │   ├── grammarRoles.js   # 文法の 7 つの分類
    │   ├── compare.js        # 6 つの言語の比較
    │   ├── overlap.js        # 語彙リストの重なり
    │   ├── usage.js          # 文法が実際の英文に出る割合（focus.js が重点を決める）
    │   ├── coverage.js       # 語の数と、分かる割合
    │   ├── countries.js      # 国の差と共通点の値
    │   ├── connect.js        # つなげ方の研究の値と例
    │   ├── mouths.js         # 横から見た口の図の形
    │   ├── images.js         # 前置詞のイメージ（図は `/imagery/` と単語の画面で共通）
    │   ├── sounds.js         # 発音の進め方と、聞き分けの組
    │   ├── paths.js          # 学ぶ理由・道すじ・学習のタネ
    │   ├── find.js           # 「見つける」の問題・解説
    │   ├── wordIndex.js      # 番号と分類だけの軽い一覧（最初の画面と記録で使う）
    │   ├── words.js          # 英単語データの入口（中身は words.generated.json。Git には入れない）
    │   ├── groups.js         # 意味の仲間の入口（中身は groups.generated.json）
    │   ├── fields.js         # 意味の地図の分野
    │   └── grammar.js        # 文法データの入口（中身は grammar.generated.json）
    ├── components/
    │   ├── icons.jsx         # インライン SVG アイコン
    │   ├── LoadError.jsx     # 画面を読み込めなかったときの案内
    │   ├── Quiz.jsx          # ホーム（今日の分の出題も）
    │   ├── Quiz.css
    │   ├── Intro.jsx         # はじめての人のホームの、英語の成り立ちと「思い出すほど残る」
    │   ├── Progress.jsx      # 進み具合（枠組みの 5 つの段と、単語・文法・会話・読む・聞き分けの進み）
    │   ├── WordGraphs.jsx    # 覚え具合と積み上げのグラフ
    │   ├── Mistakes.jsx      # 間違えた単語（大きい単語データを読む）
    │   ├── Score.jsx         # 正解の数と割合（進み具合と結果画面で共通）
    │   ├── PathCard.jsx      # ホームの、理由の選択と今日のタネ
    │   ├── Seed.jsx          # 学習のタネ
    │   ├── Read.jsx          # 読む練習
    │   ├── Talk.jsx          # 会話の練習
    │   ├── Reader.jsx        # 文章と会話を読む画面（読む練習と会話で共通）
    │   ├── LineWords.jsx     # 文に出てくる単語の、意味・発音・語源
    │   ├── PracticeSwitch.jsx # 「練習」の中の切り替え
    │   ├── PracticeTiles.jsx # ホームの、使ってみる練習への入口
    │   ├── ExamSelect.jsx    # 試験・学校・分野から 1 つ選ぶ欄（今日の分・単語一覧で共通）
    │   ├── FreePractice.jsx  # 自由練習
    │   ├── Sounds.jsx        # 音の聞き分け
    │   ├── AskAi.jsx         # AI に聞くボタン
    │   ├── GrammarMap.jsx    # 学ぶ順番の地図
    │   ├── Breakdown.jsx     # 例文の分解
    │   ├── GrammarGoals.jsx  # 文法のゴールと到達度
    │   ├── GrammarStage.jsx  # 並べる以外の工程の問題
    │   ├── GrammarReview.jsx # 文法の復習
    │   ├── Say.jsx           # 「聞く」ボタン
    │   ├── GrammarCheck.jsx  # 例文の並べ替え
    │   ├── Find.jsx          # どこで詰まっているかを見つける 3 問と解説
    │   ├── Scene.jsx         # その絵（人や動物が役割の場所へ動く）
    │   ├── Tape.jsx          # 足元から引く線
    │   ├── Today.jsx         # ホームの「今日の分」
    │   ├── QuizSession.jsx   # 出題から結果まで（大きい単語データを読む）
    │   ├── NewWords.jsx      # 新しい単語を見て、英語を隠して言ってみる画面
    │   ├── Question.jsx      # 1 問の出題と採点（今日の分・自由練習・復習・結果画面で共通）
    │   ├── Meaning.jsx       # 意味の広がりの図と、意味の仲間（単語の画面で共通）
    │   ├── MeaningMap.jsx    # 意味の地図
    │   ├── WordFacts.jsx     # 品詞・試験の札、発音記号、語源、反対の意味・派生語・つづりが似た語
    │   ├── GuideLinks.jsx    # 単語・文法から、触れているガイドの章へのリンク
    │   ├── Settings.jsx      # 設定
    │   ├── QuizEnd.jsx       # 出題の結果と、間違えた問題の復習
    │   ├── QA.jsx            # Q&A
    │   ├── Result.jsx        # 1問ごとの正誤フィードバック
    │   ├── Result.css
    │   ├── Review.jsx        # 復習（間違えたままの語と、時期が来た語）
    │   ├── Review.css
    │   ├── WordList.jsx      # 単語一覧（検索付き。意味の地図へ切り替えられる）
    │   ├── WordList.css
    │   ├── GrammarList.jsx   # 文法一覧（カテゴリ・検索付き）
    │   └── GrammarList.css
    └── utils/
        ├── route.js          # 画面と URL の対応、タブの題
        ├── history.js        # 「戻る」のための、履歴の扱い
        ├── follow.js         # アプリの中のリンク（新しいタブで開く操作はブラウザに任せる）
        ├── route.test.mjs / history.test.mjs / menu.test.mjs  # URL・「戻る」・メニューのテスト
        ├── aliases.js        # 使うのをやめた id の記録の読み替え
        ├── paths.test.mjs    # 理由・タネ・単語の数のテスト
        ├── findWords.js      # 英文の中の語を、収録語に結びつける
        ├── openRow.js        # 単語一覧で、開いて出す行の決まり
        ├── deviceVoice.js    # 音声を読み込めないときに使う、端末の声の選び方（おかしな声を避ける）
        ├── speak.js          # 英語を鳴らす
        ├── voice.js          # 作った音声の声と、ファイル名の決まり
        ├── practice.js       # 読んだ・話した・聞き分けた・試した記録と、やった数
        ├── practice.test.mjs # その記録のテスト
        ├── askAi.js          # AI に渡す質問の文とリンク
        ├── grammarGoals.js   # 文法のゴール・到達度・並べ替えの答え合わせ
        ├── goals.test.mjs    # ゴール・並べ替え・目指す力・AI に聞くリンクのテスト
        ├── srs.js            # 復習の間隔と今日の分の計算
        ├── exams.js          # 試験・学校段階の目安と、新しい単語を出す順
        ├── backup.js         # 設定の既定値、記録の書き出しと読み込みの検査
        ├── settings.js       # 設定の読み書き
        ├── ics.js            # カレンダーの予定
        ├── guides.js         # 単語・文法に触れているガイドの章
        ├── theme.js          # 画面の色
        ├── utils.test.mjs    # 上の計算のテスト
        ├── question.js       # 4 択の選択肢、穴埋め、意味合いで選ぶ問題の作り方
        └── storage.js        # localStorage操作ユーティリティ
```

## データ

単語も文法も `data/` の CSV が正本で、ビルドして JS に同梱します。回答の記録だけが localStorage に入ります。

```mermaid
erDiagram
  WORDS ||--|{ SENSES : "word_id で参照"
  WORDS ||--o| CORES : "word_id で参照"
  WORDS ||--|{ GROUP_WORDS : "word_id で参照"
  WORD_GROUPS ||--|{ GROUP_WORDS : "group_id で参照"
  WORDS ||--o{ ALIASES : "word_id で参照"
  WORDS ||--o{ RESULT : "wordId で参照"
  WORDS {
    number id "一度使った番号は使い回さない"
    string word
  }
  SENSES {
    number word_id
    number no "1 からの連番"
    string pos "品詞"
    string ja
    string how "中心のイメージからの広がり方"
    string example "英語の例文"
    string example_ja "例文の日本語訳"
  }
  CORES {
    number word_id
    string core "中心のイメージ"
  }
  WORD_GROUPS {
    number id
    string field "意味の地図の分野"
    string kind "similar / scale / set"
    string title "仲間がどれも持っている意味"
    string low "scale の片方の端"
    string high "scale のもう片方の端"
  }
  GROUP_WORDS {
    number group_id
    number no "並べる順"
    number word_id
    number sense "どの意味で入るか"
    string note "その語だけの意味合い"
  }
  ALIASES {
    number old_id "使うのをやめた id"
    number word_id
  }
  RESULT {
    number wordId
    boolean isCorrect
    number timestamp "Date.now() のミリ秒"
    boolean free "自由練習での回答だけに付く"
  }
  GRAMMAR {
    number id
    string category "19 種類"
    string title
    string explanation
    string structure "構文のパターン"
    string stage "学習指導要領で初めて出る学校段階"
  }
```

| 置き場所 | 中身 |
|---|---|
| `data/words.csv`・`data/senses.csv` | `WORDS` と `SENSES`。意味は 1 語に 5 つまで。問題と一覧に出す和訳は、はじめの 2 つ |
| `data/cores.csv` | `CORES`。いくつもの意味を持つ語の、中心のイメージ |
| `data/word_groups.csv`・`data/group_words.csv` | `WORD_GROUPS` と `GROUP_WORDS`。意味の仲間と、仲間の中での意味合い |
| `data/aliases.csv` | `ALIASES`。古い id で残る回答の記録を、今の単語の記録として数える |
| `data/links.csv` | 単語どうしの繋がり（類義語・反意語・派生語・綴りの似た語）。1 組 1 行 |
| `data/lists.csv` | 公開の語彙リストでのレベル（CEFR）と順位 |
| `data/units.csv` | 単元。レベルごとに、よく使う語から 10 語までで区切る |
| `data/etymology.csv`・`data/word_parts.csv`・`data/parts.csv` | 語源と語の部品。出典に説明の無い語には付けない |
| `data/word_splits.csv` | 語源の図の、分け方の例外。`sense` は中に残る語の意味の番号で、0 なら分けない |
| `data/pronunciations.csv` | 発音記号 (アメリカ発音)。`pos` が空の行は、最初に出す意味の読みで、どの語にも要る。品詞で読みが変わる語 (record など) は、その品詞の行を足す |
| `data/tips.csv` | 日本人がつまずきやすい点。1 語に 1 つまで |
| `data/path_words.csv` | 学ぶ理由ごとに先に出す単語と、その分野での意味 |
| `data/grammar.csv`・`data/grammar_examples.csv` | `GRAMMAR` と例文 |
| `data/grammar_needs.csv`・`data/grammar_parts.csv` | 先に要る文法と、例文の分解 |
| `data/languages.csv`・`data/countries.csv`・`data/country_languages.csv` | 世界のことば地図の、言語と国の名前・人口・国ごとの言語の割合の推計・公用語の印。`scripts/assign-countries.mjs` が書くので、手で直さない |
| `data/language_surveys.csv`・`data/country_english.csv`・`data/country_spoken.csv` | 言語を話せるか（読み書きできるか）を調べた調査と、国ごとの、英語とほかの言語の値。手で書く |
| `data/world_languages.csv` | 世界の言語を話す人数（母語の人と合計。単位は 100 万人）。手で書く |
| localStorage の `vocab-quiz-results` | `RESULT` の配列を JSON にしたもの。回答するたびに末尾に 1 件足す。上限は無い |
| localStorage のほかのキー | `vocab-settings`（設定）、`vocab-find`（詰まる所）、`vocab-grammar`（並べられた例文）、`vocab-grammar-log`（文法の復習）、`vocab-practice`（読んだ・話した・聞き分けた・試した） |

進み具合は、保存した `RESULT` をその都度読み直して計算します（`utils/storage.js`）。

- `getStats()`: 総回答数・正解数と、単語ごとの正解数・不正解数を出す
- `resetResults()`: 設定の「記録を消す」で、キーごと消す

単語データは大きいので、ヘッダーとメニューを先に描き、画面と単語データはそのあとに読み込みます（`App.jsx` の `React.lazy`）。設定の読み書き（`utils/settings.js`）は、単語データに頼らないように分けています。

覚え具合は、回答の記録だけから `utils/srs.js` が計算します。予定日より前の正解では間隔を延ばさず、間違えると最初に戻します。日付は端末の 0 時で変わります。設定は localStorage の `vocab-settings` に別に保存します。

## 単語データの直し方

1. `data/` の CSV を直す。単語を足すときは、`words.csv` に使っていない id で 1 行、`senses.csv` に意味を 1 行以上、`pronunciations.csv` に発音記号を 1 行、`group_words.csv` に仲間を 1 つ以上足す
2. 単語を足したときは `node scripts/assign-lists.mjs` と `node scripts/assign-units.mjs` を走らせ、分類と単元を付ける。決まった割り当ては動かない
3. `npm run data` で検査する。誤りがあれば、ファイル名と行番号（行をまたぐ誤りは単語の id）を出して止まる

`npm run data` は、メモリの中に作った SQLite の表（`schema.sql`）に CSV を入れて検査し、`src/data/` の `words.generated.json`・`groups.generated.json`・`grammar.generated.json` を書き出します。`npm run dev` と `npm run build` の前にも自動で動くので、誤ったデータは公開されません。SQLite はこのときだけ使い、ブラウザでは動きません。

分類と単元の決まりは次のとおりです。

- 試験の分類は、実施団体の公表した一覧ではなく、公開の語彙リストから推した目安です（出典は [`data/LICENSE-lists.md`](../data/LICENSE-lists.md)）。英検は CEFR から読み替え、A1 を 3 級、A2 を準 2 級、B1 を 2 級、B2 を準 1 級、C1 と C2 を 1 級とします（[英検協会の対応表](https://www.eiken.or.jp/cse/)で、そのレベルを判定できる一番下の級）
- 同じ単元に、類義語と綴りの似た語を並べません。新しい単語を出すときは、反対語と、似た意味・程度の仲間も含めて 10 語以上離します。一緒に覚えると混ざりやすいためです
- 新しい単語と答え合わせの画面では、仲間・反対語・綴りの似た語・同じ語根の語は、もう正解したことのある語だけを出します（根拠は `/connect/`）。間違えて選んだ語は、まだ正解していなくても並べて、違いを見せます。単語一覧と意味の地図では、すべて出します
- クイズの誤答は、正解と同じ品詞でレベルの近い語から選び、類義語と訳の重なる語を除きます。綴りの似た語をもう覚えていれば、並べて比べられるように 1 つ混ぜます（`src/utils/question.js`）
- 意味合いで選ぶ問題は、`group_words.csv` の `note` を問いに使います。問いの語が出てくる所は、答えが見えないように空欄にします。問いの語の名前で説明している語（infant の「baby のかたい言い方」）は、正解が 2 つになるので、その語の選択肢に入れません
- 文法の学校段階は、学習指導要領の解説（[中学校](https://www.mext.go.jp/content/20210531-mxt_kyoiku01-100002608_010.pdf)・[高等学校](https://www.mext.go.jp/content/1407073_09_1_2.pdf)）で初めて出てくる段階です。書かれていないものは `none` にします

意味のつながりの決まりは次のとおりです。守られていないと `npm run data` が止まります。

- どの語も、1〜5 つの仲間に入れます。`similar` は似た意味、`scale` は程度の順、`set` は同じ場面・同じ種類・全体と部分です
- `similar` と `scale` には、その語だけの意味合い（`note`）を全員に書きます。和訳のくり返しでなく、仲間と比べて違う所を書きます
- `links.csv` の類義語は、違いを書いた仲間で一緒にいなければなりません。類義語の行は、クイズで正解が 2 つにならないようにするために使います
- 意味が 2 つより多い語や、意味が離れて見える語には、中心のイメージ（`cores.csv`）と、そこからの広がり方（`senses.csv` の `how`）を書きます。もとが別の語なら `how` に `別の語` と書きます。品詞が変わるだけの語（vacuum: 掃除機 / 掃除機をかける）には書きません
- 中心のイメージは、覚えるための説明です。語源の事実は `etymology.csv` に書きます

### 語源の図の分け方

細かく分けるほど、分かりやすくなるわけではありません。station を `sta（立つ）＋ -tion` に分けても、残る `sta` は英語の語でも、よく見る部品でもなく、覚える物が増えるだけです。そこで、分けるのは 1 語につき 1 回、2 つまでとし、次の順に決めます（`scripts/word-split.mjs`）。

1. 派生語（`links.csv` の `family`）としてつながっている収録語が中に残れば、そこで分ける: collection = collect ＋ -ion
2. 残らなければ、A1・A2 の語は分けない。B1 からの語は、2 つの部品で綴りの全部が埋まるときだけ分ける: transport = trans- ＋ port
3. どちらでもなければ分けず、もとの意味と、同じ語根の語だけを見せる: station は「立っている所」

決まりどおりに分けると意味が合わない語は、`word_splits.csv` に書きます（impatient の patient は「患者」ではなく「忍耐強い」）。もとの語に意味が 2 つ以上ある語を足したときは、図の意味が合っているかを見ます。部品の表は、章「語の部品」にあります。

単語をまとめたり消したりするときは、古い id を `aliases.csv` に足します。CSV は BOM 付きの UTF-8 で、表計算でそのまま開けます。

### 文の言い方と単語

文章と会話の文を押したときに出る言い方と意味は、`src/data/linePhrases.json` に書きます（`src/utils/findWords.js` の `findItems` が読みます）。

- `phrases`: 分けると意味が変わる言い方と、その意味。`"excuse me": "すみません"`。中の語の意味を足せば分かる言い方（next month）は入れません。変化した形も同じ言い方とみなします（looking for は look for）
- `lines`: 文ごとの、その文での意味。次のときだけ書きます
  - いつもの意味（単語の 1 番の意味か、`phrases` の意味）と違うとき
  - 変化した形が、それ自体も収録語のとき。もとの語を書いて選びます（saw を「のこぎり」でなく see にする）
  - 見せない語（人の名前など）。意味を空にします
- 意味は、番号でなく言葉で書きます。`senses.csv` を並べ直しても、ずれないようにするためです

文章や会話の文を足したり直したりしたときは、ここも見直します。文に出てこない言い方や、もう無い文が残っていると、テスト（`src/utils/readings.test.mjs`）が落ちます。

## ガイドの作り方

`guide/` の Markdown から、`npm run data` が `public/guide/<章>/index.html` を作ります。検索から直接開けるよう、アプリの画面ではなく、章ごとに URL を持つ静的なページにしています。`sitemap.xml` も同時に作ります。

章の組み立ては、身近な疑問 → 図 → 答え → 節（図か表と、出典のある説明）→「学習に使うと」→「確かめる」3 問です。この順と数は、テスト（`scripts/build-guide.test.mjs`）が全部の章で確かめます。知らない用語は、出てきた所で説明します。

- `[[demand]]`: 単語へのリンク。単語データの 1 つ目の意味が付く。別の意味にするなら `[[demand|求める]]`、付けないなら `[[demand|]]`。札の中で `[[*trans*port]]` と書くと、囲んだ文字に印が付く。収録していない語なら止まる
- `[HW 205]`: 出典と、印刷されたページ番号。画面では、出る順の小さな番号になる。出典は `guide/sources.json` に書く。法令や統計の表のようにページ番号が無いものは、`[JPT]` と名前だけを書く。章の終わりの一覧には「ページ番号なし」と出る（ほかの言い方にするなら、`sources.json` の `at` に書く）
- `{図 受け身を習う学年}`: `scripts/figures.mjs` の図。値は、その章の本文か表にあるものだけを使う
- `[題](../章の名前/)`: ほかの章へのリンク。章でないページで書けるのは、国の比較（`../../countries/`）だけ。それ以外は止まる
- 事実を述べる節に出典が 1 つも無ければ止まる。「学習に使うと」「確かめる」と注意の節は当サイトが作るので、出典が無くてもよい。部品の表の節は、章の末尾にまとめて出典を書く

図・答え・問題は、` ```名前 ` から ` ``` ` までの間に、1 行に 1 つずつ書きます（`scripts/blocks.mjs`）。中身を書くだけで、見た目は `src/guide/chapter.css` が決めます。

| 名前 | 使う所 | 1 行の書き方 |
|---|---|---|
| `並べかえ` | 押すと札が動く図。2〜4 つの並びを順に見せる | `だれが: 犬*が* \| 何を: 人*を* \| どうする: かんだ = 説明` |
| `組` | 同じ意味の、2 つの言い方 | `help \| 助け \| [[aid\|]]`（1 行目は左右の見出し） |
| `くらべ` | 3 つの言葉で、同じ意味の語。似ているほうを `*…*` で囲むと、色が付く | `water（水） \| *Wasser* \| eau`（1 行目は `英語 \| ドイツ語 / de \| フランス語 / fr`） |
| `札` | 分野ごとの語 | `法律 = judge（裁判官） \| [[jury]]` |
| `流れ` | 移り変わり | `beef = 牛と牛肉 → 牛肉だけ` |
| `段` | 重なった言葉の層。上ほど硬い言葉 | `ラテン語から = interrogate \| 硬い` |
| `年表` | 時代。名前のあとに、はじめと終わりの年を書く | `1300-1350 = いちばん多く入った時期` |
| `割合` | 全体の中の割合。名前のあとに、全体の名前を書く。最後の行（そのほか）は灰色になる | `今も使う \| 約 4 分の 3 \| 75` |
| `答え` | 最初の疑問への、ひとことの答え | ふつうの文 |
| `問題` | 選ぶと、その場で説明が出る問題。1 行目が問い | `○ 答え = 説明`、`× ちがう答え = 説明` |

- 「並べかえ」と「問題」は、JavaScript を使わない。見えない選択ボタン（`radio`）が今の並びを持ち、CSS が札を動かす。語順のように席が決まっている図は、図の名前の次の行に `席: だれが | どうする | 何を` と書く
- 1 つの語を部品に分けて並べるときは、`trans + port + ation = 説明` のように `+` でつなぐ。読み上げでは、1 つの語になる
- 語の一部に印を付けるときは、`*k*nife` のように囲む。見出しに `ラテン語 / la` と書くと、その列の語の言語になる
- 日本語に混ざる英語は、`_port_（運ぶ）` のように `_…_` で囲む。本文も、節の題も、図の見出しも同じ。読み上げが英語の声になる。囲み忘れると、テストが落ちる
- `※` で始まる行は、図の下の注になる
- 書き方が違えば、`npm run data` が、章の名前と直す所を出して止まる

章でない読み物は、`pages/*.html` か `build-guide.mjs` の中で作ります。足したら `scripts/reading-cards.mjs` に、目次の題・一言・小さな絵を書きます。目次に無いページがあれば止まります。

### 世界のことば地図

`/world-map/` は、上の帯と余白のある枠に入れず、画面いっぱいに出します。上の帯（メニュー・設定・GitHub）は、欄のいちばん下に置きます。文・世界の言語・国の一覧・出典は、ほかの読み物と同じく HTML に書き出し（`scripts/world-page.mjs`）、地図だけをブラウザで描きます（`src/world/map.js`。ライブラリは使わない）。

英語を話す人の割合は、次の順に選びます。

1. **話せるかを調べた値**: 国勢調査か、国全体を対象にした調査の値（`country_english.csv`）。原文でその数字を読んでから足す。母語や家で話す言語だけを数えた値、試験の点、習った人の数は使わない。力を段階で答える調査では、初歩だけの人は入れない
2. **読み書きができるかを調べた値**: 同じ表の、`skill` が `write` の調査。数字を出す所には「読み書き」と書く（地図の名札だけは、幅が狭いので省く）
3. **推計**: Unicode CLDR の値（`country_languages.csv` の英語の行）。数字を出す所には、どこでも「約」を付ける
4. **資料なし**: どれも無い国。`unused` に理由がある推計も使わない

`unused` の理由は 4 つです。`empty` は定住する人がいない所、`count` は割合でなく人数で書かれた古い値、`literacy` は、どの言語かを問わず、読み書きのできる人の割合から作った値（識字率との差が 2 ポイント以内か、それより高く、英語をもとにした言葉でない言語を 10% 以上の人が話す国）、`doubt` は元の表の注や国の調査と食い違うか、根拠が書かれていないものです。

英語のほかの言語は、調査の値（`country_spoken.csv`）がある国ではそれだけを使い、ほかの国では推計を使います。推計は、元の表に古い値や、読み書きのできる人の割合が混ざっているので、`scripts/assign-countries.mjs` の中で直しています。どれも、理由か出典を一緒に書きます。

| 名前 | 直すもの |
|---|---|
| `FIX`・`SPANISH` | ほかの資料と大きく食い違う割合。置きかえるか、出さない |
| `UNKNOWN` | 広く話されているか公用語なのに、割合の分からない言語。割合を 0 と書き、画面には名前と「資料なし」を出す |
| `OFFICIAL` | 公用語の印。国全体での公用語（法律で決めていない、事実上のものも入る）に付け、一部の地域だけのものには付けない |
| `MAIN` | おもな言語（`main`）。地図の色にする。ふつうは割合がいちばん大きい言語で、英語の値だけが、あとから習った人も数えている国などを直す |

- 数字を出す所には、どの言語でも、推計なら「約」を付けます。調査の値には付けません
- 欄には「おもな言語は、◯◯」と書きます。あとから習った人も数えると、それより多くの人が話す言語があれば、並べて書きます（ベルギーは「オランダ語とフランス語」）
- 国と言語と国の形は、`node scripts/assign-countries.mjs` が作り直します。取るデータの版は、台本の中で固定しています
- 国境は、日本の立場で引いた版です。線を減らすと小さい島から消えるので、400 km² 以上の島と、国でいちばん大きい島は必ず残します
- 世界の言語の割合は、`world_languages.csv` の人数を、`countries.csv` の人口の合計で割ります
- `map.js` は、ページのいちばん下から `import()` で呼びます。`<script type="module">` で書くと、Safari では CSS が届く前に動いて、地図の色が抜けることがあります。「戻る」で戻ったときは、消えていることがあるので描き直します
- `src/world/` の JavaScript は、Vite を通さずにそのまま配ります。対象のブラウザ（Safari 16・Chrome 107・Firefox 104）に無い命令は使いません。よく使うものは検査が止めます
- 国を探す欄は、漢字の名前を読みでも探せます。漢字の入った国や、おもな言語の名前を足したら、`text.js` の `READING` に読みを足します（抜けは検査が止めます）

## グラフの決まり

- 値は、いつも文字でも書く。長さや色が読み取れなくても分かるように
- 色は `tokens.css` の `--chart-1`〜`--chart-3`。色の見え方が違っても見分けられるか、検査して決めた。4 つ目が要るときは、灰色か濃淡を使う
- 違う研究や、上限の違うテストの数字を、1 つのグラフに並べない
- 図の中の文字は図と一緒に縮むので、狭い画面では大きめに書く

## 見た目と画面の幅

- ダークモードは、同じ役割の色を `tokens.css` の `:root[data-theme="dark"]` で差し替える
- 明るく親しみやすいテーマ（生成りの地色＋白カード＋朱色アクセント）
- 背景: `#FBF8F2`（生成り）/ カード: `#FFFFFF`
- アクセント: `#C9461F`（朱）/ 復習: `#B7791F`（琥珀）
- 正解: `#1E7F6E`（ティール）/ 不正解: `#C9461F`（朱）。赤／緑の対比は使わない
- フォント: Zen Maru Gothic（日本語）＋ Nunito（英単語・数字）
- 押すと開く 1 行（単語一覧・進み具合・Q&A）は、`index.css` の `.rows` と `.row` を使う

画面の幅には、次のように合わせます。

- 中身の段組みはブレークポイントを設けず、`flex-wrap` と `repeat(auto-fit, minmax(min(Npx, 100%), 1fr))` で折り返す
- ヘッダーとメニューだけ 839px 以下で組み方を変える（`App.css` と、読み物の `src/guide/guide.css` の `@media (max-width: 839px)`）。ヘッダーにはロゴと、設定・GitHub のアイコンを置き、メニューは画面の下に固定したタブにする。5 つのタブと「練習」の切り替えは、320px まで 1 段に収まる。下のタブに本文の最後が隠れないよう、`.app-main` の下の余白を広げる。GitHub のリンクは、メニューと 1 段に収まるよう、919px 以下で文字を消してアイコンだけにする
- スマホ幅ではカード・選択肢が 1 列になる

## ビルドと公開

`main` に push すると、GitHub Actions（`.github/workflows/deploy.yml`）がビルドして GitHub Pages に公開します。公開先は `https://maco165.github.io/english-vocab-app/` で、`vite.config.js` の `base` を `/english-vocab-app/` にしてパスを合わせています。

```mermaid
flowchart LR
  push["main に push"] --> build
  subgraph build["build ジョブ"]
    direction TB
    co["checkout"] --> node["setup-node（Node 22, npm のキャッシュ）"] --> ci["npm ci"] --> t["npm test"] --> vb["npm run build<br/>（単語データの検査 → vite build → dist/）"] --> up["upload-pages-artifact<br/>（dist）"]
  end
  build --> deploy["deploy ジョブ<br/>deploy-pages"]
  deploy --> site["GitHub Pages"]
```

同じグループ（`pages`）の実行が重なったときは、古いほうを取り消します（`concurrency.cancel-in-progress`）。PR の段階で動くチェックはありません。

## README の絵の作り直し方

README の看板と画面の写真（`docs/images/`）は、`scripts/render-readme.cjs` が作ります。見た目を変えたら、撮り直します。

```bash
npm run build && npm run preview   # 別の端末で開いたままにする
NODE_PATH=<playwright のある node_modules> node scripts/render-readme.cjs http://localhost:4173/english-vocab-app/
```

ホームの写真には、台本の中で作った見本の記録を使います。
