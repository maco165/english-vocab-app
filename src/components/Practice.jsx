import { getPractice } from "../utils/practice";
import { ArrowIcon } from "./icons";
import "./Practice.css";

// 覚えたものを使う場所への入口。数は、読んだ・話した記録から
export default function Practice({ onOpen }) {
  const { read, talked } = getPractice();
  const cards = [
    ["read", "読む練習", "短い文章 44 本。分からない文は、文法までさかのぼれます。", `${Object.keys(read).length} / 44 本`],
    ["talk", "会話の練習", "文法 58 項目に 1 つずつ。読んだら、AI と役を分けて話します。", `${talked.length} / 58`],
    ["sounds", "音の聞き分け", "L と R など、通じにくくなる音から。", null],
    ["words", "意味の地図", "似た語の意味合いの違いと、同じ場面の仲間をたどります。", null, { view: "map" }],
  ];
  return (
    <section className="practice">
      <h2>覚えたら、使ってみる。</h2>
      <div>
        {cards.map(([page, title, text, count, to]) => (
          <button key={title} onClick={() => onOpen(page, to)}>
            <b>
              {title} <ArrowIcon size={16} />
            </b>
            <span>{text}</span>
            {count && <small>{count}</small>}
          </button>
        ))}
      </div>
    </section>
  );
}
