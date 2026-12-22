import words from "../data/words";
import { eikenGrade, LINK_LABEL, POS_LABEL } from "../utils/exams";
import "./WordFacts.css";

const byId = new Map(words.map((w) => [w.id, w]));

// 品詞と試験の目安の札
export function WordTags({ word }) {
  const grade = eikenGrade(word);
  const tags = [
    ...new Set(word.senses.map((s) => POS_LABEL[s.pos])),
    grade && `英検${grade}`,
    word.toeic && "TOEIC",
    word.toefl && "TOEFL",
  ].filter(Boolean);
  return (
    <ul className="word-tags" aria-label="品詞と試験の目安">
      {tags.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

// 繋がる単語。onPick があれば、押してその単語へ移れる
export function WordLinks({ word, onPick }) {
  const groups = Object.keys(LINK_LABEL).filter((type) => word.links[type]);
  if (groups.length === 0) return null;
  return (
    <dl className="word-links">
      {groups.map((type) => (
        <div key={type} className="word-links-row">
          <dt>{LINK_LABEL[type]}</dt>
          <dd>
            {word.links[type].map((id) => {
              const other = byId.get(id);
              const body = (
                <>
                  <span className="word-link-en">{other.english}</span> {other.japanese}
                </>
              );
              return onPick ? (
                <button key={id} className="word-link" onClick={() => onPick(other)}>
                  {body}
                </button>
              ) : (
                <span key={id} className="word-link">
                  {body}
                </span>
              );
            })}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// 2 つ目からの意味 (最初の意味の例文は、呼ぶ側が出している)
export function MoreSenses({ word }) {
  return word.senses.slice(1).map((s) => (
    <div key={s.ja} className="more-sense">
      <p className="word-example">
        <span className="more-sense-ja">{s.ja}</span> {s.example}
      </p>
      <p className="word-example-ja">{s.exampleJa}</p>
    </div>
  ));
}
