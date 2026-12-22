import { FINDINGS, WALLS } from "../data/find";
import { getFind } from "../utils/settings";
import Tape from "./Tape";
import { ArrowIcon, ExternalLinkIcon } from "./icons";
import "./Intro.css";

// 初めて来た人へ。どこから始めるかを決めてあげ、最初の 3 問までの線だけを見せる
export function FirstLine({ onFind }) {
  return (
    <section className="first-line">
      <p className="first-line-think">
        自分は、どこが足りないんだろう。
        <br />
        どこから、始めればいいんだろう。
      </p>
      <h1>
        最初の線は、
        <wbr />
        こちらで引きます。
      </h1>
      <Tape marks={["いま", "3 問だけ"]} to={1} />
      <p>
        ぜんぶやろうとしなくて大丈夫です。まず<b>この線の先まで</b>
        。英文に合う絵を選ぶと、どこから始めればよいかの目安が分かります。
      </p>
      <button className="btn-primary" onClick={onFind}>
        線の先まで行ってみる（約 2 分）
        <ArrowIcon size={18} />
      </button>
    </section>
  );
}

// 学び始めた人には、小さく置く
export function FindAgain({ onFind }) {
  const last = getFind();
  const walls = WALLS.filter((w) => last?.includes(w.key)).map((w) => w.name);
  return (
    <section className="find-again">
      <div>
        <h2>どこで詰まっているかを見つける</h2>
        <p>{walls.length > 0 ? `前回の目安: ${walls.join("、")}` : "英文に合う絵を選ぶ 3 問。約 2 分です。"}</p>
      </div>
      <button className="btn-secondary" onClick={onFind}>
        {last ? "もう一度" : "やってみる"}
      </button>
    </section>
  );
}

export function Findings() {
  return (
    <section className="findings">
      <h2>調べて分かったこと</h2>
      <p>この道場の作り方は、研究と、実際の英文を数えた結果をもとに決めています。</p>
      <div className="findings-items">
        {FINDINGS.map((f) => (
          <article key={f.big}>
            <h3>{f.big}</h3>
            <p>{f.fact}</p>
            <p className="findings-so">
              <b>だから</b> {f.so}
            </p>
            <a href={f.url} target="_blank" rel="noopener noreferrer">
              {f.source} <ExternalLinkIcon size={12} />
            </a>
          </article>
        ))}
      </div>
      <p>ここで伸ばせるのは、読む力と単語です。話す力には、人と話す練習が別に要ります。</p>
    </section>
  );
}
