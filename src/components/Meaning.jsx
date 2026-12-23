import { groupsOf, meaningIn } from "../data/groups";
import { CORES } from "../data/images";
import Say from "./Say";
import "../core-image.css";
import "./Meaning.css";

const APART = "別の語";
const PICTURES = new Map(CORES.map((c) => [c.word, c.svg])); // 前置詞は、中心のイメージを図でも見せる

// 意味の広がり。中心のイメージから、それぞれの意味へ枝を伸ばす。
// mark は、例文の中のその語に印を付ける関数。brief は、初めて会う画面。意味は問題に出す 2 つまで、例文は 1 つだけにする。
// 2 つ目からの意味は、新しい語を覚えるのと同じくらい手間がかかる (/connect/)
export function Senses({ word, mark = (text) => text, brief = false }) {
  const many = word.senses.length > 1;
  const shown = brief ? word.senses.slice(0, 2) : word.senses;
  const rest = word.senses.length - shown.length;
  return (
    <div>
      {word.core && (
        <p className="senses-core">
          <span>中心のイメージ</span> <b>{word.core}</b>
          {PICTURES.has(word.english) && (
            <svg className="core-image" viewBox="0 0 100 80" aria-hidden="true" dangerouslySetInnerHTML={{ __html: PICTURES.get(word.english) }} />
          )}
        </p>
      )}
      <ul className={word.core ? "senses-list is-spread" : "senses-list"}>
        {shown.map((s, i) => (
          <li key={i} className={s.how === APART ? "is-apart" : undefined}>
            {many && (
              <p className="sense-head">
                <b>{s.ja}</b> {s.how && <span>{s.how === APART ? "もとは別の語。同じつづりになった" : s.how}</span>}
              </p>
            )}
            {(!brief || i === 0) && (
              <>
                <p className="word-example">
                  <span>{mark(s.example, word.english)}</span>
                  <Say text={s.example} label="例文" />
                </p>
                <p className="word-example-ja">{s.exampleJa}</p>
              </>
            )}
          </li>
        ))}
      </ul>
      {rest > 0 && <p className="group-rest">ほかに {rest} つの意味。クイズの答え合わせで見られます。</p>}
    </div>
  );
}

// 仲間の 1 組。here は、いま見ている語。known があれば、1 回でも正解した語だけを並べる。learned があれば、正解した語に印を付ける。
// まだ知らない似た語どうしを並べると、取り違えやすい (/connect/)
export function Group({ group, here, known, learned, onPick }) {
  const shown = group.words.filter((m) => !known || m.word === here || known.has(m.word.id));
  const rest = group.words.length - shown.length;
  const mine = here && shown.find((m) => m.word === here);
  // 1 行ずつか、札を並べるか。同じ場面の仲間でも、長い説明が多ければ 1 行ずつにする
  const rows = group.kind !== "set" || group.words.filter((m) => m.note.length > 12).length > group.words.length / 2;
  const alone = group.kind === "set" && known && shown.length === 1; // 並べる相手がまだいない
  return (
    <section className={`group is-${group.kind} ${rows ? "is-rows" : "is-chips"}`}>
      <h3>
        {mine && here.senses.length > 1 && <span className="group-sense">{here.senses[mine.sense - 1].ja.split("、")[0]}</span>}
        「{group.title}」の仲間
      </h3>
      {group.kind === "scale" && <p className="group-end">{group.low}</p>}
      <ul hidden={alone}>
        {shown.map((m) => {
          const done = learned?.has(m.word.id);
          return (
            <li key={m.word.id} className={m.word === here ? "is-here" : done ? "is-learned" : undefined}>
              {onPick && m.word !== here ? (
                <button lang="en" onClick={() => onPick(m.word)}>
                  {m.word.english}
                </button>
              ) : (
                <b lang="en">{m.word.english}</b>
              )}
              <span>
                {meaningIn(m)}
                {done && <span className="visually-hidden">（正解した語）</span>}
              </span>
            </li>
          );
        })}
      </ul>
      {group.kind === "scale" && <p className="group-end">{group.high}</p>}
      {rest > 0 && <p className="group-rest">ほかに {rest} 語。クイズで正解すると、ここに並びます。</p>}
    </section>
  );
}

export function Groups({ word, known, onPick }) {
  return (
    <div className="groups">
      {groupsOf.get(word.id).map(({ group }) => (
        <Group key={group.id} group={group} here={word} known={known} onPick={onPick} />
      ))}
    </div>
  );
}
