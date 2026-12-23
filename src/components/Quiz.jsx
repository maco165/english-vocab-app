import { useEffect, useState, lazy, Suspense } from "react";
import words from "../data/wordIndex";
import { shuffleArray } from "../utils/shuffle";
import { getFind } from "../utils/settings";
import { getResults } from "../utils/storage";
import { Origins, Recall } from "./Intro";
import Readings from "./Readings";
import PathCard from "./PathCard";
import Practice from "./Practice";
import Today from "./Today";
import { ArrowIcon } from "./icons";
import LoadError from "./LoadError";
import "./Quiz.css";

// 出題には和訳や例文の入った大きいデータが要る。最初の画面を描いたあとに読んでおく
const loadSession = () => import("./QuizSession");
const QuizSession = lazy(loadSession);

// モード選択画面
function QuizStart({ onStart, onStartToday, onFind, onPath, onReview, onOpen }) {
  const [customCount, setCustomCount] = useState(50);
  // 初めての人には英語の成り立ちから、学び始めた人には今日の分から見せる
  const [isNew] = useState(() => getResults().length === 0 && getFind() === null);

  return (
    <div className="quiz-start">
      {isNew && <Origins onFind={onFind} titleAs="h1" />}
      {isNew && <PathCard onOpen={onPath} />}
      <Today onStart={onStartToday} onReview={onReview} titleAs={isNew ? "h2" : "h1"} />
      {!isNew && <PathCard onOpen={onPath} />}
      <Practice onOpen={onOpen} />
      {!isNew && <Origins onFind={onFind} titleAs="h2" />}
      <Recall />
      <Readings />

      <section className="free-practice">
        <div className="free-practice-head">
          <h2>自由練習</h2>
          <p>問題数を選んでスタート。全{words.length}語から出題されます。</p>
        </div>

      <div className="mode-buttons">
        <button className="mode-btn" onClick={() => onStart(30)}>
          <span className="mode-count">30</span>
          <span className="mode-label">問モード</span>
          <span className="mode-desc">すきま時間にサクッと</span>
        </button>
        <button className="mode-btn" onClick={() => onStart(100)}>
          <span className="mode-count">100</span>
          <span className="mode-label">問モード</span>
          <span className="mode-desc">じっくり集中して</span>
        </button>
        <button className="mode-btn full" onClick={() => onStart(words.length)}>
          <span className="mode-count">{words.length}</span>
          <span className="mode-label">全問モード</span>
          <span className="mode-desc">全単語を制覇</span>
        </button>
      </div>

      <div className="mode-custom">
        <div className="custom-text">
          <label className="custom-label" htmlFor="custom-count">
            カスタム
          </label>
          <span className="custom-desc">
            好きな問題数で始める（1〜{words.length}）
          </span>
        </div>
        <div className="custom-input-row">
          <input
            id="custom-count"
            type="number"
            className="custom-input"
            min={1}
            max={words.length}
            value={customCount}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              if (!isNaN(v)) setCustomCount(Math.min(Math.max(v, 1), words.length));
            }}
          />
          <span className="custom-suffix">問</span>
          <button
            className="btn-primary custom-start-btn"
            onClick={() => onStart(customCount)}
          >
            スタート
            <ArrowIcon size={18} />
          </button>
        </div>
      </div>
      </section>
    </div>
  );
}

export default function Quiz({ onFind, onPath, onReview, onOpen }) {
  const [plan, setPlan] = useState(null); // { reviews, fresh, freeCount }。items は { id, form }
  const [run, setRun] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => loadSession().catch(() => {}), 1500);
    return () => clearTimeout(timer);
  }, []);

  const begin = (next) => {
    window.scrollTo(0, 0);
    setPlan(next);
    setRun(run + 1);
  };
  const startFree = (count) =>
    begin({ reviews: shuffleArray(words).slice(0, count).map(({ id }) => ({ id, form: "en-ja" })), fresh: [], freeCount: count });

  if (plan === null) {
    return (
      <QuizStart
        onFind={onFind}
        onPath={onPath}
        onReview={onReview}
        onOpen={onOpen}
        onStart={startFree}
        onStartToday={(reviews, fresh) => begin({ reviews, fresh, freeCount: null })}
      />
    );
  }
  return (
    <LoadError>
      <Suspense fallback={<p className="app-loading">問題を用意しています…</p>}>
        <QuizSession
          key={run}
          reviews={plan.reviews}
          fresh={plan.fresh}
          onRetry={plan.freeCount === null ? null : () => startFree(plan.freeCount)}
          onBack={() => setPlan(null)}
        />
      </Suspense>
    </LoadError>
  );
}
