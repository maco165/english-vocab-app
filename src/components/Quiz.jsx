import { useState, lazy, Suspense } from "react";
import words from "../data/words";
import { shuffleArray } from "../utils/question";
import { getFind } from "../utils/settings";
import { getResults } from "../utils/storage";
import { ForJapanese, Origins, Recall } from "./Intro";
import PathCard from "./PathCard";
import Question from "./Question";
import Today, { NewWords } from "./Today";
import { ArrowIcon } from "./icons";
import "./Quiz.css";

// 結果画面は Astryx の部品と CSS を使うので、最初の読み込みに含めず、結果を出すときに読む。
const QuizEnd = lazy(() => import("./QuizEnd"));

// モード選択画面
function QuizStart({ onStart, onStartToday, onFind, onPath }) {
  const [customCount, setCustomCount] = useState(50);
  // 初めての人には英語の成り立ちから、学び始めた人には今日の分から見せる
  const [isNew] = useState(() => getResults().length === 0 && getFind() === null);

  return (
    <div className="quiz-start">
      {isNew && <Origins onFind={onFind} titleAs="h1" />}
      {isNew && <PathCard onOpen={onPath} />}
      <Today onStart={onStartToday} titleAs={isNew ? "h2" : "h1"} />
      {!isNew && <PathCard onOpen={onPath} />}
      {!isNew && <Origins onFind={onFind} titleAs="h2" />}
      <Recall />
      <ForJapanese />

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

export default function Quiz({ onFind, onPath }) {
  const [phase, setPhase] = useState("start"); // "start" | "study" | "playing" | "end"
  const [queue, setQueue] = useState([]); // 出題する { word, form } の並び
  const [studyCount, setStudyCount] = useState(0); // queue の末尾にある新しい単語の数
  const [freeCount, setFreeCount] = useState(null); // 自由練習の問題数。今日の分なら null
  const [index, setIndex] = useState(0);
  const [mistakes, setMistakes] = useState([]);
  const [correctCount, setCorrectCount] = useState(0);

  const begin = (items, fresh, count) => {
    setQueue([...items, ...fresh]);
    setStudyCount(fresh.length);
    setFreeCount(count);
    setIndex(0);
    setMistakes([]);
    setCorrectCount(0);
    setPhase(fresh.length > 0 ? "study" : "playing");
  };

  const startFree = (count) =>
    begin(shuffleArray(words).slice(0, count).map((word) => ({ word, form: "en-ja" })), [], count);

  const handleAnswer = (isCorrect) => {
    if (isCorrect) setCorrectCount((c) => c + 1);
    else setMistakes((m) => [...m, queue[index].word]);
  };

  const handleNext = () => {
    if (index + 1 >= queue.length) setPhase("end");
    else setIndex(index + 1);
  };

  if (phase === "start") {
    return <QuizStart onFind={onFind} onPath={onPath} onStart={startFree} onStartToday={(reviews, fresh) => begin(reviews, fresh, null)} />;
  }

  if (phase === "study") {
    return (
      <NewWords
        words={queue.slice(queue.length - studyCount).map((q) => q.word)}
        onNext={() => {
          window.scrollTo(0, 0);
          setPhase("playing");
        }}
      />
    );
  }

  if (phase === "end") {
    return (
      <Suspense fallback={null}>
        <QuizEnd
          total={queue.length}
          correct={correctCount}
          mistakes={mistakes}
          onRetry={freeCount === null ? null : () => startFree(freeCount)}
          onBack={() => setPhase("start")}
        />
      </Suspense>
    );
  }

  const { word, form } = queue[index];
  return (
    <div className="quiz">
      <div className="quiz-progress">
        <span className="quiz-count">
          {index + 1} / {queue.length}
        </span>
        <div className="quiz-progress-bar">
          <div className="quiz-progress-fill" style={{ width: `${((index + 1) / queue.length) * 100}%` }} />
        </div>
        <span className="quiz-score">正解 {correctCount}</span>
      </div>
      <Question key={index} word={word} form={form} onAnswer={handleAnswer} onNext={handleNext} />
    </div>
  );
}
