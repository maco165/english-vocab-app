import { MORE_SEEDS } from "./seeds.js";

// 学ぶ理由ごとの道すじ。サイト全体の枠組み「なぜ → どこで詰まる → 何から → どう練習 → 本物で試す」の、理由で変わる所をまとめる。
// アプリの進み具合 (Progress.jsx) と、静的なページ /approach/ (scripts/build-guide.mjs) の両方で使う

export const GROUPS = [
  { aim: "read", label: "読むため" },
  { aim: "speak", label: "話すため" },
];

export const FRAME = [
  { key: "why", name: "なぜ", text: "学ぶ理由を 1 つ選ぶ。理由で、要る英語が変わる。" },
  { key: "where", name: "どこで詰まる", text: "英文に合う絵を選ぶ 3 問で、迷う所の目安を見つける。" },
  { key: "what", name: "何から", text: "目的に合う単語と文法だけを、先に覚える。" },
  { key: "how", name: "どう練習", text: "目的と同じ向きで思い出す。間を空けて、もう一度。" },
  { key: "real", name: "本物で試す", text: "毎日 1 つの「タネ」を、実際の英語で試す。" },
];

// exam: 選んだときの単語の目標 (utils/exams.js)。null は今の目標のまま / grammar: 先にやる文法の id。空なら試験・学校のゴールを使う
// steps: どう練習するか。source が無いものは、当サイトの助言
// seeds: 学習のタネ。en と ja と、読む・言うときの手がかり (point)、試すこと (action)
export const PATHS = [
  {
    key: "tech",
    aim: "read",
    short: "技術",
    label: "技術の文書やログを読みたい",
    who: "エンジニアなど",
    exam: "tech",
    grammar: [52, 13, 36, 26, 14, 17, 11, 10],
    lead: "技術の英語は、同じ単語と同じ形のくり返しです。よく出る 274 語と、文の型から入ります。",
    steps: [
      {
        title: "自分の文章に出る単語から",
        text: "選んだ 274 語は、ログの単語の約 16%、技術文書の約 10〜13% を占めました。会話では 0.4% です。",
        source: "Kubernetes・MDN・Git の文書とログの型 1,770 件、会話の資料 GUM を、当サイトで数えた値",
        url: "https://github.com/maco165/english-vocab-app/blob/main/scripts/count-path-words.py",
      },
      {
        title: "省かれた形を知る",
        text: "ログは主語や be をよく省きます。3 語以上のログの型のうち、be があったのは約 14% でした。Connection closed は「接続が閉じられた」。",
        source: "公開のログ集 Loghub の型 1,108 件を、当サイトで数えた値",
        url: "https://github.com/logpai/loghub",
      },
      {
        title: "知っている単語の、別の意味を足す",
        text: "専門の文章では、ふだんの単語も専門の意味で多く使われます。issue や resolve は、技術での意味を単語に添えました。",
        source: "Chung と Nation (2003)。専門の文章 2 種類の単語を調べた研究。要旨で確認",
        url: "https://doi.org/10.64152/10125/66770",
      },
    ],
    seeds: [
      { en: "Connection closed by 192.0.2.1", ja: "192.0.2.1 が接続を閉じた", point: "was が省かれた受け身。by の後ろが、閉じた相手です。", action: "手元のログで closed か failed を 1 つ探し、「何が」を日本語で言う" },
      { en: "Failed password for invalid user admin", ja: "存在しない利用者 admin の、パスワードの認証に失敗した", point: "先頭の Failed が結果。for の後ろが、だれの話かを表します。", action: "ログの先頭の単語だけを 10 行読み、成功か失敗かを見分ける" },
      { en: "Could not resolve host: example.com", ja: "example.com の住所を調べられなかった", point: "resolve は、名前から住所を調べ出すこと。主語は省かれています。", action: "最近見たエラーを 1 つ開き、could not の後ろの動詞を調べる" },
      { en: "If omitted, the default value is used.", ja: "省いた場合は、初期設定の値が使われる", point: "If omitted は If it is omitted の短い形。文書でくり返し出ます。", action: "よく使うコマンドの説明で、default と書かれた所を 1 つ読む" },
      { en: "This option is deprecated and will be removed in a future release.", ja: "この選択肢は非推奨で、今後の版で取り除かれる", point: "will be removed は「取り除かれる予定」。使い続けると動かなくなる、という知らせです。", action: "使っている道具の更新の記録で、removed を 1 つ探す" },
      { en: "You must have permission to access this resource.", ja: "この資源を使うには、許可が要る", point: "must は「必ず要る」、should は「したほうがよい」、may は「してもよい」。文書では、この差が大事です。", action: "読んでいる文書で must を 1 つ見つけ、守らないとどうなるかを考える" },
      { en: "The request was canceled before it could be completed.", ja: "要求は、完了する前に取り消された", point: "was canceled が本当の動詞。before の後ろは、いつの話かの説明です。", action: "公式の文書を 1 段落だけ、翻訳を使わずに読む" },
      ...MORE_SEEDS.tech,
    ],
  },
  {
    key: "exam",
    aim: "read",
    short: "試験",
    label: "試験のために、順番に学びたい",
    who: "学生・受験する人",
    exam: null,
    grammar: [],
    lead: "範囲とゴールを先に決め、易しい所から順に埋めます。残りの数が、いつも見えます。",
    steps: [
      {
        title: "ゴールを 1 つ決める",
        text: "英検は、3級が中学卒業程度、2級が高校卒業程度と、公式に目安が示されています。文法も同じ段階で区切りました。",
        source: "日本英語検定協会「各級の目安」",
        url: "https://www.eiken.or.jp/eiken/exam/about/",
      },
      {
        title: "読み直すより、思い出す",
        text: "40 語を覚えて 1 週間後、テストを続けた人は約 80%、読み直しただけの人は約 36% を覚えていました。",
        source: "Karpicke と Roediger (2008)、Science",
        url: "https://doi.org/10.1126/science.1152408",
      },
      {
        title: "試験の日から、逆に数える",
        text: "日を空けた復習のほうが、あとまで残ります。直前にまとめず、1 日の量を小さくして早く始めます。",
        source: "Kim と Webb (2022)。48 の実験のまとめ",
        url: "https://doi.org/10.1111/lang.12479",
      },
    ],
    seeds: [
      { en: "The students taught by Mr. Sato won the prize.", ja: "佐藤先生に教わった生徒が、賞をもらった", point: "本当の動詞は won だけ。taught by Mr. Sato は、どんな生徒かの説明です。", action: "過去問の長文から 1 文選び、本当の動詞に線を引く" },
      { en: "It is important to sleep well.", ja: "よく眠ることは大切だ", point: "It は形だけの主語で、中身は to の後ろです。", action: "過去問で It is ... to の文を 1 つ探す" },
      { en: "If I had more time, I could learn French.", ja: "もっと時間があれば、フランス語を学べるのに", point: "過去形でも、いまの話。「実際は時間が無い」という意味です。", action: "「もっと時間があれば」で始まる文を、自分のことで 1 つ書く" },
      { en: "She has lived here since 2010.", ja: "彼女は 2010 年からここに住んでいる", point: "いまも住んでいます。lived だけなら、昔の話になります。", action: "since と for を使った文を、1 つずつ書く" },
      { en: "This is the city where I was born.", ja: "ここは、私が生まれた街だ", point: "where の後ろは、どんな街かの説明です。", action: "過去問を 1 問、時間を計って解き、迷った理由を 1 行で書く" },
      { en: "He is as tall as his father.", ja: "彼は父親と同じくらい背が高い", point: "as と as の間に、比べるものを入れます。", action: "間違えた問題を 1 つ選び、同じ形の文を文法のページで並べる" },
      { en: "Not knowing what to do, he asked for help.", ja: "何をすべきか分からず、彼は助けを求めた", point: "先頭の Not knowing は、he の様子の説明です。", action: "昨日間違えた問題だけを、もう一度解く" },
      ...MORE_SEEDS.exam,
    ],
  },
  {
    key: "talk",
    aim: "speak",
    short: "会話",
    label: "海外の人と話したい",
    who: "旅行・仕事・友だち",
    exam: "junior",
    grammar: [41, 3, 8, 9, 12, 5, 51],
    lead: "難しい単語を増やすより、やさしい単語をすぐ口に出せるようにします。",
    steps: [
      {
        title: "やさしい単語から",
        text: "会話を聞いて分かるのに要る単語は、2,000〜3,000 の語族という見積もりがあります。文章では 8,000〜9,000 とされます。",
        source: "van Zeeland と Schmitt (2012)。文章のほうは Nation (2006)。どちらも要旨で確認",
        url: "https://doi.org/10.1093/applin/ams074",
      },
      {
        title: "日本語から、英語を声に出す",
        text: "英語を思い出す向きで覚えると、自分で使うための力がより伸びました。復習でも、選ぶ前に声に出します。",
        source: "Webb (2009)。日本で英語を学ぶ学生の実験。要旨で確認",
        url: "https://doi.org/10.1177/0033688209343854",
      },
      {
        title: "人とやりとりして、直してもらう",
        text: "間違いを直してもらうことには、中くらいの効果があり、時間がたっても保たれました。ここは、このサイトの外で要る練習です。",
        source: "Li (2010)。33 の研究のまとめ。要旨で確認",
        url: "https://doi.org/10.1111/j.1467-9922.2010.00561.x",
      },
    ],
    seeds: [
      { en: "Have you been here before?", ja: "ここに来たことはありますか？", point: "Have you been で「行った・来たことがあるか」。会話の始めに使えます。", action: "声に出して 3 回言い、自分ならどう答えるかも言う" },
      { en: "Could you say that again?", ja: "もう一度言ってもらえますか？", point: "聞き取れないときの一言。黙るより、これが言えると会話が続きます。", action: "本を見ずに言えるまで、くり返す" },
      { en: "How do you say this in English?", ja: "これは英語で何と言いますか？", point: "単語を知らなくても、指をさして聞けます。", action: "身の回りの物を 1 つ選び、英語で何と言うか調べる" },
      { en: "I'm from Japan. How about you?", ja: "日本から来ました。あなたは？", point: "答えたあとに How about you? を足すと、相手の話が聞けます。", action: "自己紹介を 2 文で作り、声に出す" },
      { en: "What do you recommend?", ja: "おすすめは何ですか？", point: "店でも仕事でも使えます。答えは I recommend 〜 で始まることが多い形です。", action: "好きな店を 1 つ、I recommend で紹介する" },
      { en: "Let me think for a second.", ja: "少し考えさせてください。", point: "考える時間を作る一言。間が空いても、気まずくなりません。", action: "AI に「英語で簡単な質問を 3 つして」と頼み、声に出して答える" },
      { en: "It was nice talking with you.", ja: "お話しできて楽しかったです。", point: "別れるときの一言。会ったばかりの人にも使えます。", action: "今日あったことを、英語 1 文で言う" },
      ...MORE_SEEDS.talk,
    ],
  },
  {
    key: "admire",
    aim: "speak",
    short: "憧れ",
    label: "話せる人に、憧れている",
    who: "理由は、それで十分です",
    exam: "junior",
    grammar: [53, 52, 9, 46, 8, 42],
    lead: "「かっこいい」は立派な理由です。憧れを、今日できる小さなまねに変えます。",
    steps: [
      {
        title: "憧れを、小さな行動に変える",
        text: "英語を使う自分の姿を思い描ける人ほど、努力するつもりが強い傾向がありました (相関 0.61)。ただし、成績との結びつきは弱めです (0.20)。思うだけで終わらせない工夫が要ります。",
        source: "Al-Hoorie (2018)。32 の報告、約 3 万 2 千人のまとめ。要旨で確認",
        url: "https://doi.org/10.14746/ssllt.2018.8.4.2",
      },
      {
        title: "聞こえたとおりに、まねる",
        text: "聞こえた英語をすぐ追いかけて言う練習を 9 回した大学生は、音を聞き分ける力が上がりました。",
        source: "Hamada (2016)。日本の大学生 43 人。要旨で確認",
        url: "https://doi.org/10.1177/1362168815597504",
      },
      {
        title: "録音して、直す",
        text: "発音の練習には大きな効果があり、直してもらえる練習のほうがより伸びました。",
        source: "Lee ほか (2015)。86 の報告のまとめ。要旨で確認",
        url: "https://doi.org/10.1093/applin/amu040",
      },
    ],
    seeds: [
      { en: "That sounds great!", ja: "それ、いいね！", point: "sounds great をつなげて、ひと息で言います。", action: "読み上げを聞いて、同じ速さで 3 回まねる" },
      { en: "I'm working on it.", ja: "いま、やっているところです。", point: "working on it は「ワーキンゴニッ」のようにつながります。", action: "自分の声を録音して、聞き比べる" },
      { en: "No worries. Take your time.", ja: "大丈夫。ゆっくりでいいよ。", point: "短い 2 文。間を少し空けると、落ち着いて聞こえます。", action: "好きな俳優や歌手を 1 人決め、一言だけまねる" },
      { en: "What a view!", ja: "なんていい眺め！", point: "What a の後ろに物を置くだけで、感動が伝わります。", action: "見えた物で What a 〜! を 1 つ言う" },
      { en: "Let's give it a try.", ja: "試しにやってみよう。", point: "give it a try は「ギヴィラトライ」のようにつながります。", action: "好きな動画の 5 秒だけを、くり返しまねる" },
      { en: "I couldn't agree more.", ja: "まったく同感です。", point: "形は否定でも、「これ以上ないほど賛成」という意味です。", action: "鏡の前で、表情も付けて言う" },
      { en: "I'll figure it out.", ja: "なんとかします。", point: "figure out は「考えて答えを見つける」。it は間に入ります。", action: "昨日の一言を、何も見ずに言う" },
      ...MORE_SEEDS.admire,
    ],
  },
];

// どの方法にも、効く所と足りない所がある (/approach/ に載せる)
export const METHODS = [
  {
    name: "思い出すクイズ",
    good: "1 週間後に覚えていた単語の割合に、大きな差が付きました。",
    chart: { unit: "%", rows: [["テストを続けた", 80], ["読み直しだけ", 36]] },
    but: "この実験で見たのは、訳を思い出す力だけ。読む速さや、話す力までは分かりません。",
    source: "Karpicke と Roediger (2008)",
    url: "https://doi.org/10.1126/science.1152408",
  },
  {
    name: "音の聞き分け",
    good: "79 の研究のまとめで、聞き取る力がはっきり伸びました。",
    but: "自分の話す音に移る分は小さく、練習していない単語では約 4.5% の伸び。",
    source: "Uchihara ほか (2024)。31 の研究。要旨で確認",
    url: "https://doi.org/10.1017/s0142716424000195",
  },
  {
    name: "語源や由来",
    good: "慣用句の意味は、由来を読んだほうが少し多く残りました。",
    but: "形は、絵で覚えたほうが残りました。",
    chart: { unit: "%", rows: [["意味: 由来で", 63], ["意味: 絵で", 58], ["形: 由来で", 48], ["形: 絵で", 58]] },
    source: "Vasiljevic (2015)。日本の大学生 36 人",
    url: "https://e-flt.nus.edu.sg/wp-content/uploads/2020/09/v12n12015/vasiljevic.pdf",
  },
  {
    name: "AI などの会話プログラム",
    good: "17 の研究のまとめで、中くらいの効果。練習する形をしぼり、やることを決め、直してもらう作りが有効でした。",
    but: "いまの AI の直し方には、正確でないものがあります。12 の研究を見たまとめで、いちばん多い課題でした。",
    source: "Bibauw ほか (2022)。課題は Metruk (2026)。どちらも要旨で確認",
    url: "https://doi.org/10.64152/10125/73488",
  },
  {
    name: "憧れ・やる気",
    good: "英語を使う自分を思い描ける人ほど、努力する気持ちが強い傾向。",
    but: "成績との結びつきは弱め。気持ちだけでは、力になりません。",
    chart: { name: "結びつきの強さ (相関。1 がいちばん強い)", rows: [["努力する気持ち", 0.61], ["成績", 0.2]], max: 1 },
    source: "Al-Hoorie (2018)。要旨で確認",
    url: "https://doi.org/10.14746/ssllt.2018.8.4.2",
  },
];

export const pathOf = (key) => PATHS.find((p) => p.key === key) ?? null;

// その日のタネ。day は 1970 年からの日数 (utils/srs.js の dayOf)
export const seedOf = (path, day) => path.seeds[((day % path.seeds.length) + path.seeds.length) % path.seeds.length];
