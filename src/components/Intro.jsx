import { useState } from "react";
import europeMap from "../../pages/europe-map.html?raw";
import { WALLS } from "../data/find";
import { getFind } from "../utils/settings";
import { ArrowIcon } from "./icons";
import "./Intro.css";

const MAP = { __html: europeMap.replace("{root}", import.meta.env.BASE_URL) };

// 英語の成り立ち。titleAs は、画面のいちばん上に来るときだけ h1 にする
export function Origins({ onFind, titleAs }) {
  const Title = titleAs;
  const last = getFind();
  const walls = WALLS.filter((w) => last?.includes(w.key)).map((w) => w.name);
  return (
    <section className="origins-intro">
      <div className="origins-text">
        <Title>
          そもそも、英語は
          <br />
          どうできている？
        </Title>
        <p>ドイツ語の親戚としてブリテン島で生まれ、よその言葉の単語が重なりました。</p>
        <ul>
          <li className="from-old">
            <b>昔からの英語</b> <span>ask、has、an など短い語</span>
          </li>
          <li className="from-french">
            <b>フランス語から</b> <span>question、restaurant など</span>
          </li>
          <li className="from-latin">
            <b>ラテン語・ギリシャ語から</b> <span>interrogate など硬い語</span>
          </li>
        </ul>
        <div className="origins-actions">
          <button className="cta" onClick={onFind}>
            {last ? "3 問をもう一度（約 2 分）" : "まず 3 問やってみる（約 2 分）"}
            <ArrowIcon size={18} />
          </button>
          <a className="cta is-sub" href="history/">
            英語の歴史を読む
            <ArrowIcon size={18} />
          </a>
        </div>
        {walls.length > 0 && <p className="origins-last">前回の 3 問で詰まっていそうだった所: {walls.join("、")}</p>}
      </div>
      <div className="origins-map" dangerouslySetInnerHTML={MAP} />
    </section>
  );
}

function Remembered({ title, dots, percent, muted }) {
  return (
    <div className={muted ? "is-muted" : undefined}>
      <b>{title}</b>
      <div className="dots" role="img" aria-label={`40 語のうち約 ${dots} 語`}>
        {Array.from({ length: 40 }, (_, i) => (
          <i key={i} className={i < dots ? "on" : undefined} />
        ))}
      </div>
      <div className="recall-percent">
        <small>約 </small>
        {percent}
        <span>%</span>
      </div>
    </div>
  );
}

const ANSWER = "reputation";

// 思い出すと残る、という研究の結果と、その場で試せる 1 問。ここの答えは学習の記録に入れない
export function Recall() {
  const [picked, setPicked] = useState(null);
  const mark = (word) => {
    if (picked && word === ANSWER) return "is-right";
    return picked === word ? "is-wrong" : undefined;
  };
  return (
    <section className="recall">
      <h2>単語は、思い出すほど残る。</h2>
      <div className="fact-pair">
        <figure className="fact-card">
          <span className="fact-tag">出典によると</span>
          <p className="fact-lead">40 語を覚えて 1 週間後。テストを続けた人は、読み直しただけの人の 2 倍以上を覚えていた。</p>
          <div className="fact-two">
            <Remembered title={<>覚えたあとも<br />テストを続けた</>} dots={32} percent={80} />
            <Remembered title={<>覚えたあとは<br />読み直しだけ</>} dots={14} percent={36} muted />
          </div>
          <figcaption className="fact-note">
            <a href="https://doi.org/10.1126/science.1152408">
              Karpicke と Roediger (2008)、Science。大学生 40 人、スワヒリ語と英語の組
            </a>
            <br />
            研究のテストは答えを入力する形です。このサイトでは選んで答えます。
          </figcaption>
        </figure>
        <div className="fact-card is-example">
          <span className="fact-tag">例文では</span>
          <p className="fact-sub">空所に入る英単語は？</p>
          <p className="recall-sentence" lang="en">
            The restaurant has an excellent <span>{picked ? ANSWER : " "}</span>.
          </p>
          <p className="fact-sub">そのレストランは素晴らしい評判がある。</p>
          <div className="recall-choices" lang="en">
            {["atmosphere", ANSWER, "temperature", "invitation"].map((word) => (
              <button key={word} className={mark(word)} aria-pressed={picked === word} onClick={() => setPicked(word)}>
                {word}
              </button>
            ))}
          </div>
          <p className="recall-said" role="status">
            {!picked
              ? "選ぶと、答えが出ます。"
              : picked === ANSWER
                ? "正解です。reputation は「評判」。"
                : "答えは reputation「評判」。間違えて大丈夫です。"}
          </p>
        </div>
      </div>
      <p className="fact-so">
        <b>だから</b> 読む単語帳ではなく、クイズで思い出してもらいます。
      </p>
      <div>
        <a className="cta is-sub" href="research/">
          ほかの研究の結果を見る
          <ArrowIcon size={18} />
        </a>
      </div>
    </section>
  );
}

// 日本語を話す人向けの 5 つの読み物への入口
export function ForJapanese() {
  return (
    <section className="for-japanese">
      <h2>学ぶ前に、知っておくと楽なこと。</h2>
      <div className="for-japanese-cards">
        <a className="fact-card" href="overlap/">
          <span className="for-japanese-demo">
            学校 ∩ TOEIC ∩ TOEFL
          </span>
          <span className="for-japanese-demo">
            ＝ 会話の <b>86%</b>
          </span>
          <strong>試験と実際の英語の重なりを見る</strong>
          <small>どの単語と文法を、重点的にやればよいか。</small>
        </a>
        <a className="fact-card" href="how-many-words/">
          <span className="for-japanese-demo">
            <b>2,400</b> 語で
          </span>
          <span className="for-japanese-demo">
            会話の <b>94%</b>
          </span>
          <strong>何語覚えればよいかを見る</strong>
          <small>会話・ニュース・論文で、要る数は違います。</small>
        </a>
        <a className="fact-card" href="japanese-learners/">
          <span className="for-japanese-demo" lang="ja">
            私は <i>テニスを</i> <b>する</b>
          </span>
          <span className="for-japanese-demo" lang="en">
            I <b>play</b> <i>tennis</i>
          </span>
          <strong>つまずきやすい所を見る</strong>
          <small>語順・説明の位置・主語などを、6 つの言語で比べます。</small>
        </a>
        <a className="fact-card" href="pronunciation/">
          <span className="for-japanese-demo" lang="en">
            <b>l</b>ight
          </span>
          <span className="for-japanese-demo" lang="en">
            <b>r</b>ight
          </span>
          <strong>発音の進め方を読む</strong>
          <small>通じるために先に直す音を、論文をもとに並べました。</small>
        </a>
        <a className="fact-card" href="imagery/">
          <span className="for-japanese-demo" lang="en">
            <b>in</b> the box
          </span>
          <span className="for-japanese-demo" lang="en">
            <b>on</b> the box
          </span>
          <strong>イメージの使い方を読む</strong>
          <small>前置詞の図と、絵や場面で覚えるとよい所をまとめました。</small>
        </a>
      </div>
    </section>
  );
}
