import { Fragment } from "react";
import words, { parts } from "../data/words";
import { eikenGrade, LINK_LABEL, POS_LABEL } from "../utils/exams";
import "./WordFacts.css";

const byId = new Map(words.map((w) => [w.id, w]));

// 語根 → それを含む単語。接頭辞と接尾辞は広すぎるので、たどる先にしない
const byRoot = Map.groupBy(
  words.flatMap((w) =>
    (w.etymology?.parts ?? []).filter((p) => parts[p].kind === "root").map((part) => ({ part, word: w }))
  ),
  (x) => x.part
);
const MAX_RELATED = 6;

export function Ipa({ word }) {
  return word.ipa && <span className="word-ipa">{word.ipa}</span>;
}

// 英語と、最初の意味の札。onPick があれば、押してその単語へ移れる
function WordChip({ word, onPick }) {
  const body = (
    <>
      <span className="word-link-en">{word.english}</span> {word.japanese.split("、")[0]}
    </>
  );
  return onPick ? (
    <button className="word-link" onClick={() => onPick(word)}>
      {body}
    </button>
  ) : (
    <span className="word-link">{body}</span>
  );
}

// 語源: 道筋、部品を組み立てる図、もとの意味、同じ語根の語。known があれば、仲間はもう覚えた語だけを出す
export function Etymology({ word, onPick, known }) {
  const e = word.etymology;
  if (!e) return null;
  const roots = e.parts.filter((p) => byRoot.has(p));
  const related = [...new Set(roots.flatMap((p) => byRoot.get(p).map((x) => x.word)))].filter((w) => w !== word && (!known || known.has(w.id)));
  return (
    <div className="etymology">
      <p className="etymology-head">
        <span className="etymology-label">語源</span> {e.path}
      </p>
      <p className="etymology-build">
        {e.parts.map((p, i) => (
          <Fragment key={i}>
            {i > 0 && <i>＋</i>}
            <span className={`etymology-part is-${parts[p].kind}`}>
              <b lang="en">{parts[p].forms.split(", ")[0]}</b>
              {parts[p].meaning}
            </span>
          </Fragment>
        ))}
        {e.parts.length > 0 && <i>→</i>}
        <span className="etymology-note">「{e.note}」</span>
      </p>
      {related.length > 0 && (
        <div className="etymology-related">
          <span>
            <b lang="en">{roots.map((p) => parts[p].forms.split(", ")[0]).join("・")}</b> の仲間
          </span>
          {related.slice(0, MAX_RELATED).map((w) => (
            <WordChip key={w.id} word={w} onPick={onPick} />
          ))}
        </div>
      )}
    </div>
  );
}

// 品詞と試験の目安の札
export function WordTags({ word }) {
  const grade = eikenGrade(word);
  const tags = [
    ...new Set(word.senses.map((s) => POS_LABEL[s.pos])),
    grade && `英検${grade}`,
    word.toeic && "TOEIC",
    word.toefl && "TOEFL",
    word.tech !== null && "技術",
  ].filter(Boolean);
  return (
    <ul className="word-tags" aria-label="品詞と試験の目安">
      {tags.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

// 繋がる単語。onPick があれば、押してその単語へ移れる。
// known があれば、「同じ仲間」のほかは、もう覚えた語だけを出す。まだ知らない似た語どうしを並べると、取り違えやすい (/connect/)
export function WordLinks({ word, onPick, known }) {
  const idsOf = (type) => (word.links[type] ?? []).filter((id) => type === "family" || !known || known.has(id));
  const groups = Object.keys(LINK_LABEL).filter((type) => idsOf(type).length > 0);
  if (groups.length === 0) return null;
  return (
    <dl className="word-links">
      {groups.map((type) => (
        <div key={type} className="word-links-row">
          <dt>{LINK_LABEL[type]}</dt>
          <dd>
            {idsOf(type).map((id) => (
              <WordChip key={id} word={byId.get(id)} onPick={onPick} />
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// 2 つ目からの意味 (最初の意味の例文は、呼ぶ側が出している)
// 日本語を話す人がつまずきやすい点
export function Tip({ word }) {
  return (
    word.tip && (
      <p className="word-tip">
        <b>つまずきやすい点（{word.tip.kind}）</b> {word.tip.text}
      </p>
    )
  );
}

// 技術の文書やログでの意味 (ふだんの意味と違うときだけ)
export function TechNote({ word }) {
  return (
    word.tech && (
      <p className="tech-note">
        <b>技術では</b> {word.tech}
      </p>
    )
  );
}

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
