import { REPO, TOTALS } from "../data/menu";
import words from "../data/wordIndex";
import { DAY_LIMIT } from "../utils/srs";
import { ChevronDownIcon } from "./icons";
import "./QA.css";

// 答えはコードの動きに合わせる。動きを変えたらここも直す。
const items = [
  {
    id: "about",
    q: "どんなアプリですか？",
    a: `4 択のクイズで、英単語を覚えるための Web アプリです。収録しているのは英単語 ${words.length} 語と、英文法 ${TOTALS.grammar} 項目です。`,
  },
  {
    id: "account",
    q: "登録やログインは必要ですか？",
    a: "必要ありません。サーバーを持たないアプリなので、ページを開けばすぐに使えます。",
  },
  {
    id: "count",
    q: "1 日にどのくらい学びますか？",
    a: `「今日の分」に、復習の時期が来た単語と新しい単語が出ます。新しい単語は 1 日 5・10・20 語から設定で選べます。復習と合わせて 1 日に出すのは、その ${DAY_LIMIT} 倍（10 語なら ${10 * DAY_LIMIT} 語）までで、復習が溜まった日は新しい単語が減ります。もっと解きたいときは、「練習」の「自由練習」で、学んだ語・目標の語・全部の語から、好きな数を解けます。`,
  },
  {
    id: "choices",
    q: "選択肢はどう作られていますか？",
    a: "正解 1 つと、同じ品詞でレベルの近い単語 3 つを、順番を混ぜて並べています。似た意味の単語は、正解が 2 つにならないように除いています。30 日後の復習では、反対に、似た意味の単語を並べて、意味合いで選ぶ問題も出ます。",
  },
  {
    id: "review",
    q: "「復習」にはどの単語が出ますか？",
    a: "「練習」の「復習」に、間違えたままの単語と、復習の時期が来た単語が出ます。正解するたびに次は 1・3・7・14・30 日後と間が空き、最後まで正解すると「覚えた」になります。間違えると最初の間隔に戻ります。自由練習で解いただけで、まだ学び始めていない単語は入りません。",
  },
  {
    id: "exam",
    q: "英検や TOEIC の分類は、何をもとにしていますか？",
    a: "公開されている語彙リストから推した目安で、試験の実施団体が公表した出題語の一覧ではありません。英検は CEFR のレベルから読み替え、TOEFL には学術語のリストを使っています。",
  },
  {
    id: "storage",
    q: "学習の記録はどこに保存されますか？",
    a: "使っているブラウザの中 (localStorage) にだけ保存され、外部には送られません。別の端末へは、設定の「記録を書き出す」で作ったファイルを読み込んで移せます。ブラウザのサイトデータを消すと記録も消えます。",
  },
  {
    id: "reset",
    q: "記録を消すには？",
    a: "設定の「記録を消す」で消せます。消す前に書き出しておくと、あとで読み込んで戻せます。",
  },
  {
    id: "phone",
    q: "スマホでも使えますか？",
    a: "使えます。画面の幅が狭いときは、メニューが画面の下に並びます。",
  },
];

const Out = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

export default function QA() {
  return (
    <div className="qa">
      <h1>Q&amp;A</h1>
      <ul className="rows">
        {items.map(({ id, q, a }, i) => (
          <li key={id}>
            <details open={i === 0}>
              <summary className="row">
                <b>{q}</b>
                <ChevronDownIcon size={18} />
              </summary>
              <p className="row-body">{a}</p>
            </details>
          </li>
        ))}
      </ul>
      <p>
        ほかの質問や不具合の報告は、<Out href={`${REPO}/issues`}>GitHub の Issues</Out> で受け付けています。
      </p>
      <p>
        語彙リストの出典: CEFR-J Wordlist 1.5（東京外国語大学 投野由紀夫研究室）、Octanove Vocabulary Profile C1/C2、New General Service List・TOEIC Service
        List・New Academic Word List（Browne, C. ほか）。<Out href={`${REPO}/blob/main/data/LICENSE-lists.md`}>ライセンスと変えた点</Out>
        。語源と発音記号の出典: Wiktionary 英語版（CC BY-SA 4.0）。<Out href={`${REPO}/blob/main/data/LICENSE-wiktionary.md`}>変えた点</Out>
      </p>
    </div>
  );
}
