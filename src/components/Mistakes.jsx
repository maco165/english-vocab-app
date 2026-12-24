import words from "../data/words";
import { CircleIcon, XIcon } from "./icons";

const byId = new Map(words.map((w) => [w.id, w]));

// 間違えた単語を、間違いの多い順に 1 語 1 行で並べる。list は [[単語の id, { correct, incorrect }]]。押すと単語の画面へ移る
export default function Mistakes({ list, shown, onMore, onOpen }) {
  const rows = list.map(([id, s]) => ({ word: byId.get(Number(id)), ...s })).sort((a, b) => b.incorrect - a.incorrect);
  return (
    <>
      <ul className="rows">
        {rows.slice(0, shown).map(({ word, correct, incorrect }) => (
          <li key={word.id}>
            <button className="row word-row" onClick={() => onOpen("words", { word: word.english })}>
              <b lang="en">{word.english}</b>
              <span>{word.japanese}</span>
              <small aria-label={`正解 ${correct} 回、不正解 ${incorrect} 回`}>
                <CircleIcon size={12} />
                {correct}
                <XIcon size={12} />
                {incorrect}
              </small>
            </button>
          </li>
        ))}
      </ul>
      {rows.length > shown && (
        <button className="btn-secondary rows-more" onClick={onMore}>
          続きを見る（残り {rows.length - shown} 語）
        </button>
      )}
    </>
  );
}
