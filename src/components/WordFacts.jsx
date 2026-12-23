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
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const level = (w) => (w.cefr ? LEVELS.indexOf(w.cefr) : LEVELS.length);

// 語の綴りに見えている語根の形。見えない語根 (strategy の act) は、仲間を並べても手がかりにならない
const visibleRoot = (part, word) => parts[part].forms.split(", ").sort((a, b) => b.length - a.length).find((f) => word.english.toLowerCase().includes(f));

// 発音記号。品詞で読みが変わる語は、その品詞の読みも続ける
export function Ipa({ word }) {
  return word.ipa.map(([pos, ipa]) => (
    <Fragment key={pos}>
      {" "}
      <span className="word-ipa">
        {pos && `${POS_LABEL[pos]}は `}
        {ipa}
      </span>
    </Fragment>
  ));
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

// 語源: 道筋、分けると分かりやすい語だけの組み立ての図 (決まりは scripts/word-split.mjs)、もとの意味、同じ語根の語。
// known があれば、仲間はもう覚えた語だけを出す
export function Etymology({ word, onPick, known }) {
  const e = word.etymology;
  if (!e) return null;
  const roots = e.parts.filter((p) => byRoot.has(p) && visibleRoot(p, word));
  const related = [...new Set(roots.flatMap((p) => byRoot.get(p).map((x) => x.word)))]
    .filter((w) => w !== word && (!known || known.has(w.id)))
    .sort((a, b) => level(a) - level(b) || a.order - b.order);
  return (
    <div className="etymology">
      <p className="etymology-head">
        <span className="etymology-label">語源</span> {e.path}
      </p>
      <p className="etymology-build">
        {e.split?.map((piece, i) => (
          <Fragment key={i}>
            {i > 0 && <i>＋</i>}
            {piece.word && onPick ? (
              <button className="etymology-part is-word" onClick={() => onPick(byId.get(piece.word))}>
                <b lang="en">{piece.text}</b>
                {piece.meaning}
              </button>
            ) : (
              <span className={`etymology-part is-${piece.word ? "word" : parts[piece.part].kind}`}>
                <b lang="en">{piece.text}</b>
                {piece.meaning}
              </span>
            )}
          </Fragment>
        ))}
        {e.split && e.note && <i>→</i>}
        {e.note && <span className="etymology-note">「{e.note}」</span>}
      </p>
      {related.length > 0 && (
        <div className="etymology-related">
          <span>
            {roots.map((p, i) => (
              <Fragment key={p}>
                {i > 0 && "・"}
                <b lang="en">{visibleRoot(p, word)}</b>（{parts[p].meaning.split("、")[0]}）
              </Fragment>
            ))}
            の仲間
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

// 反対の意味・派生語・つづりが似た語。似た意味の語は、違いと一緒に Meaning.jsx が、語源の図に出る語は Etymology が出す。
// onPick があれば、押してその単語へ移れる。
// known があれば、派生語のほかは、もう覚えた語だけを出す。まだ知らない似た語どうしを並べると、取り違えやすい (/connect/)
export function WordLinks({ word, onPick, known }) {
  const inPicture = word.etymology?.split?.find((p) => p.word)?.word;
  const idsOf = (type) =>
    (word.links[type] ?? []).filter((id) => (type === "family" ? id !== inPicture : !known || known.has(id)));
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
