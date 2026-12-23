import { PATHS } from "../data/paths";
import admire from "../data/readings/admire.json";
import exam from "../data/readings/exam.json";
import talk from "../data/readings/talk.json";
import tech from "../data/readings/tech.json";
import { useKept } from "../utils/history";
import { addRead, getPractice } from "../utils/practice";
import { getSettings } from "../utils/settings";
import { READING_VOICE } from "../utils/voice";
import PracticeSwitch from "./PracticeSwitch";
import Reader, { BackButton } from "./Reader";
import { CheckIcon } from "./icons";

const READINGS = { tech, exam, talk, admire };
const LEVELS = { 1: "やさしい", 2: "ふつう", 3: "むずかしい" };
// 会話は、文の頭の「A: 」を話す人として分ける
const split = (line) => {
  const m = /^([AB]): (.*)$/.exec(line.en);
  return m ? { ...line, who: m[1], en: m[2] } : line;
};

// 読む練習。選んだ理由の文章を先に出す。id は tech-03 (1 本) か tech (その一覧)
export default function Read({ id = "", onOpen }) {
  const from = id.split("-")[0];
  const [{ key }, keep] = useKept({ key: Object.hasOwn(READINGS, from) ? from : getSettings().path || "exam" });
  const { read } = getPractice();
  const list = READINGS[key];
  const current = list.find((r) => r.id === id);

  if (current) {
    const next = list[list.indexOf(current) + 1];
    return (
      <div className="reading">
        <BackButton onClick={() => onOpen("read", { read: key })}>文章の一覧へ</BackButton>
        <Reader
          title={current.title}
          kind={`${current.kind} · ${LEVELS[current.level]}`}
          lines={current.lines.map(split)}
          questions={current.questions}
          voice={READING_VOICE[key]}
          onEnd={(right) => addRead(current.id, right)}
        >
          {(ended) =>
            ended &&
            next && (
              <button className="btn-primary" onClick={() => onOpen("read", { read: next.id })}>
                次の文章「{next.title}」へ
              </button>
            )
          }
        </Reader>
      </div>
    );
  }
  return (
    <>
      <PracticeSwitch page="read" onOpen={onOpen} />
      <div className="reading">
        <h1>読む練習</h1>
        <p>短い文章を読んで、3 つの問いに答えます。分からない文は、文法の分解まで戻れます。</p>
        <div className="filter-row" role="group" aria-label="学ぶ理由で選ぶ">
          {PATHS.map((p) => (
            <button key={p.key} className={`category-btn ${p.key === key ? "active" : ""}`} aria-pressed={p.key === key} onClick={() => keep({ key: p.key })}>
              {p.short}
            </button>
          ))}
        </div>
        <p className="reading-count">
          {list.filter((r) => r.id in read).length} / {list.length} 本 読んだ
        </p>
        <ol className="reading-list">
          {list.map((r) => (
            <li key={r.id}>
              <button onClick={() => onOpen("read", { read: r.id })}>
                <b>{r.title}</b>
                <small>
                  {r.kind} · {LEVELS[r.level]}
                </small>
                {r.id in read && (
                  <em>
                    <CheckIcon size={16} /> {read[r.id]} / 3
                  </em>
                )}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
