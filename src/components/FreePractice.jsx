import { useState, lazy, Suspense } from "react";
import words from "../data/wordIndex";
import { EXAMS } from "../utils/exams";
import { leaveRun, startRun, useKept } from "../utils/history";
import { getSettings } from "../utils/settings";
import { shuffleArray } from "../utils/shuffle";
import { cardStates } from "../utils/srs";
import { getWordResults } from "../utils/storage";
import LoadError from "./LoadError";
import PracticeSwitch from "./PracticeSwitch";
import { ArrowIcon } from "./icons";
import "./FreePractice.css";

const QuizSession = lazy(() => import("./QuizSession"));

const NOT_YET = "まだ学び始めていない語は、解いても復習の予定に入りません。";

// 出す範囲。目標を決めていなければ、全部の語と同じなので出さない
function loadRanges() {
  const states = cardStates(getWordResults());
  const goal = EXAMS[getSettings().exam];
  return [
    { key: "learned", label: "学んだ語", pool: words.filter((w) => states.has(w.id)), note: "学び始めた語だけを出します。間違えた語は、復習に戻ります。" },
    goal && { key: "goal", label: "目標の語", pool: words.filter(goal.learn), note: `目標の「${goal.label}」の語を出します。${NOT_YET}` },
    { key: "all", label: "全部の語", pool: words, note: `全部の語から出します。${NOT_YET}` },
  ].filter(Boolean);
}

// 自由練習。範囲と問題数を選んで解く
export default function FreePractice({ onOpen }) {
  const [ranges] = useState(loadRanges);
  const [{ range, count }, keep] = useKept({ range: null, count: 50 });
  const [questions, setQuestions] = useState(null); // [{ id, form }]
  const [run, setRun] = useState(0);
  const usable = ranges.filter((r) => r.pool.length > 0);
  const { pool, note } = usable.find((r) => r.key === range) ?? usable[0];
  const counts = [
    ...[[30, "すきま時間に"], [100, "じっくり"]].filter(([n]) => n < pool.length),
    ...(pool.length <= 100 ? [[pool.length, "この範囲の全部"]] : []),
  ];

  const start = (n) => {
    startRun();
    window.scrollTo(0, 0);
    setQuestions(shuffleArray(pool).slice(0, n).map(({ id }) => ({ id, form: "en-ja" })));
    setRun(run + 1);
  };

  if (questions) {
    return (
      <LoadError>
        <Suspense fallback={<p className="app-loading">問題を用意しています…</p>}>
          <QuizSession
            key={run}
            reviews={questions}
            fresh={[]}
            free
            backLabel="自由練習へ"
            onRetry={() => start(questions.length)}
            onBack={leaveRun}
          />
        </Suspense>
      </LoadError>
    );
  }
  return (
    <>
      <PracticeSwitch page="free" onOpen={onOpen} />
      <div className="free-practice">
        <h1>自由練習</h1>
        <div className="filter-row" role="group" aria-label="出す範囲">
          {ranges.map((r) => (
            <button
              key={r.key}
              className={`category-btn ${r.pool === pool ? "active" : ""}`}
              aria-pressed={r.pool === pool}
              disabled={r.pool.length === 0}
              onClick={() => keep({ range: r.key })}
            >
              {r.label} {r.pool.length.toLocaleString()}
            </button>
          ))}
        </div>
        <p>{note}</p>
        <div className="free-counts">
          {counts.map(([n, text]) => (
            <button key={text} onClick={() => start(n)}>
              <b>
                {n}
                <small>問</small>
              </b>
              <span>{text}</span>
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(Math.min(count, pool.length));
          }}
        >
          <label htmlFor="free-count">好きな数</label>
          <input
            id="free-count"
            type="number"
            min={1}
            max={pool.length}
            value={Math.min(count, pool.length)}
            onChange={(e) => {
              const n = parseInt(e.target.value, 10);
              if (!isNaN(n)) keep({ count: Math.min(Math.max(n, 1), pool.length) });
            }}
          />
          <span>問</span>
          <button className="btn-primary">
            スタート
            <ArrowIcon size={18} />
          </button>
        </form>
      </div>
    </>
  );
}
