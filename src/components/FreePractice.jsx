import { useState, lazy, Suspense } from "react";
import words from "../data/wordIndex";
import { leaveRun, startRun } from "../utils/history";
import { shuffleArray } from "../utils/shuffle";
import LoadError from "./LoadError";
import PracticeSwitch from "./PracticeSwitch";
import { ArrowIcon } from "./icons";
import "./FreePractice.css";

const QuizSession = lazy(() => import("./QuizSession"));

// 自由練習。問題数を選んで、全部の単語から解く
export default function FreePractice({ onOpen }) {
  const [count, setCount] = useState(50);
  const [questions, setQuestions] = useState(null); // [{ id, form }]
  const [run, setRun] = useState(0);

  const start = (n) => {
    startRun();
    window.scrollTo(0, 0);
    setQuestions(shuffleArray(words).slice(0, n).map(({ id }) => ({ id, form: "en-ja" })));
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
        <p>全 {words.length} 語から出します。今日の分とは別に、好きなだけ解けます。</p>
        <div className="free-counts">
          {[
            [30, "すきま時間に"],
            [100, "じっくり"],
            [words.length, "全部の語"],
          ].map(([n, note]) => (
            <button key={n} onClick={() => start(n)}>
              <b>
                {n}
                <small>問</small>
              </b>
              <span>{note}</span>
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(count);
          }}
        >
          <label htmlFor="free-count">好きな数</label>
          <input
            id="free-count"
            type="number"
            min={1}
            max={words.length}
            value={count}
            onChange={(e) => {
              const n = parseInt(e.target.value, 10);
              if (!isNaN(n)) setCount(Math.min(Math.max(n, 1), words.length));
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
