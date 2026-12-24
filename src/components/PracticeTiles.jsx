import { TOTALS } from "../data/menu";
import words from "../data/wordIndex";
import { getPractice } from "../utils/practice";
import "./PracticeTiles.css";

// ホームの、使ってみる練習への入口。数は、読んだ・話した記録から
export default function PracticeTiles({ onOpen }) {
  const { read, talked } = getPractice();
  const tiles = [
    ["talk", "会話の練習", `${talked.length} / ${TOTALS.talk}`],
    ["read", "読む練習", `${Object.keys(read).length} / ${TOTALS.read}`],
    ["sounds", "音の聞き分け", `${TOTALS.sounds} 組`],
    ["words", "意味の地図", `${words.length} 語`, { view: "map" }],
  ];
  return (
    <section className="practice-tiles">
      <h2>覚えたら、使ってみる。</h2>
      <div>
        {tiles.map(([page, title, count, to]) => (
          <button key={title} onClick={() => onOpen(page, to)}>
            <b>{title}</b>
            <small>{count}</small>
          </button>
        ))}
      </div>
    </section>
  );
}
