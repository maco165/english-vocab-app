import { lazy, Suspense, useState } from "react";
import words from "../data/words";
import { leaveRun, startRun } from "../utils/history";
import { cardStates, dayOf, dueIds, formFor, grammarDue } from "../utils/srs";
import { getGrammarDone, getGrammarLog, getSettings } from "../utils/settings";
import { getStats, getWordResults } from "../utils/storage";
import PracticeSwitch from "./PracticeSwitch";
import Question from "./Question";
import { ArrowIcon, CheckIcon, RefreshIcon, XIcon } from "./icons";
import "./Quiz.css";
import "./Review.css";

const GrammarReview = lazy(() => import("./GrammarReview"));

const byId = new Map(words.map((w) => [w.id, w]));
const MAX_DOTS = 30;

// 復習の時期が来た単語 (間違えたままの単語も含む)
function loadDue() {
  const states = cardStates(getWordResults());
  return dueIds(states, dayOf(Date.now()))
    .map((id) => ({ word: byId.get(id), form: formFor(states.get(id), getSettings().aim) }));
}

function pick(due, lastId, n) {
  if (due.length === 0) return null;
  const others = due.filter((d) => d.word.id !== lastId);
  const from = others.length > 0 ? others : due;
  const item = from[Math.floor(Math.random() * from.length)];
  return { ...item, n, missed: getStats().wordStats[item.word.id].incorrect };
}

function WordReview() {
  const [due, setDue] = useState(loadDue);
  const [current, setCurrent] = useState(() => pick(due, null, 0));

  const handleNext = () => {
    const next = loadDue();
    setDue(next);
    setCurrent(pick(next, current.word.id, current.n + 1));
  };

  if (!current) {
    return (
      <div className="review-empty">
        <div className="review-empty-icon">
          <CheckIcon size={32} />
        </div>
        <h1>今日の単語の復習はありません</h1>
        <p>
          学び始めた単語のうち、間違えたものと、復習の時期が来たものがここに出ます。
          <br />
          新しい単語は、ホームの「今日の分」で学べます。
        </p>
      </div>
    );
  }

  return (
    <div className="quiz">
      <div className="review-banner">
        <div className="review-banner-main">
          <span className="review-banner-icon">
            <RefreshIcon size={18} />
          </span>
          <div className="review-banner-text">
            <p className="review-banner-title">復習モード</p>
            <p className="review-banner-desc">
              正解するたびに、次に出るまでの間隔が延びます
            </p>
          </div>
        </div>
        <span className="review-remaining">残り {due.length} 語</span>
      </div>

      <Question
        key={current.n}
        word={current.word}
        form={current.form}
        note={
          current.missed > 0 && (
            <span className="badge badge-ng review-last">
              これまで <XIcon size={14} /> {current.missed}回
            </span>
          )
        }
        onNext={handleNext}
      />

      {due.length <= MAX_DOTS && (
        <div className="review-dots" aria-hidden="true">
          {due.map((d) => (
            <span
              key={d.word.id}
              className={`review-dot ${d.word.id === current.word.id ? "current" : ""}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// 復習の画面。文法の復習があれば上に置き、始めたらそれだけを見せる
export default function Review({ onOpen }) {
  const [grammar] = useState(() => grammarDue(getGrammarDone(), getGrammarLog(), dayOf(Date.now())).length);
  const [open, setOpen] = useState(false);
  if (open) {
    return (
      <div className="quiz">
        <h1 className="review-grammar-title">文法の復習</h1>
        <Suspense fallback={<p className="app-loading">読み込んでいます…</p>}>
          <GrammarReview onDone={leaveRun} />
        </Suspense>
      </div>
    );
  }
  return (
    <>
      <PracticeSwitch page="review" onOpen={onOpen} />
      {grammar > 0 && (
        <div className="review-grammar">
          <p>
            <b>文法の復習</b> {grammar} 項目
          </p>
          <button
            className="btn-secondary"
            onClick={() => {
              startRun();
              window.scrollTo(0, 0);
              setOpen(true);
            }}
          >
            始める
            <ArrowIcon size={16} />
          </button>
        </div>
      )}
      <WordReview />
    </>
  );
}
