import { useState } from "react";
import Question from "./Question";
import Score from "./Score";
import "./QuizEnd.css";

const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

// onRetry は自由練習だけにある (今日の分は、同じ量をもう一度は出さない)
export default function QuizEnd({ total, correct, mistakes, free, onRetry, onBack, backLabel = "ホームへ" }) {
  const [reviewMode, setReviewMode] = useState(false);
  const [remaining, setRemaining] = useState(mistakes);
  const [current, setCurrent] = useState(null); // 出題中の { word, n }。n は問題ごとに変える

  const startReview = () => {
    window.scrollTo(0, 0);
    setReviewMode(true);
    setRemaining(mistakes);
    setCurrent({ word: pickOne(mistakes), n: 0 });
  };

  // 正解した語は handleAnswer が remaining から外している。全部外れたら復習完了を出す
  // (current を null にし、reviewMode は true のまま)。間違えた語は残し、次は別の語を優先して出す。
  const handleAnswer = (isCorrect) => {
    if (isCorrect) setRemaining((prev) => prev.filter((w) => w.id !== current.word.id));
  };
  const handleNext = () => {
    if (remaining.length === 0) {
      window.scrollTo(0, 0);
      setCurrent(null);
      return;
    }
    const others = remaining.filter((w) => w.id !== current.word.id);
    setCurrent({ word: pickOne(others.length > 0 ? others : remaining), n: current.n + 1 });
  };

  if (reviewMode && current) {
    return (
      <div className="quiz">
        <p className="quiz-count">間違えた問題の復習 · 残り {remaining.length} 語</p>
        <Question key={current.n} word={current.word} free={free} onAnswer={handleAnswer} onNext={handleNext} />
      </div>
    );
  }

  // 目立たせるボタンは 1 つだけ。間違いがあれば復習、なければもう一度、それも無ければ戻る
  const hasMistakes = !reviewMode && mistakes.length > 0;
  return (
    <div className="quiz">
      <section className="quiz-end">
        <h1>{reviewMode ? "復習完了！" : "クイズ終了！"}</h1>
        {reviewMode ? <p>間違えた問題を、すべて正解しました。</p> : <Score correct={correct} total={total} />}
        <div className="quiz-end-buttons">
          {hasMistakes && (
            <button className="btn-primary" onClick={startReview}>
              間違えた問題を復習（{mistakes.length} 問）
            </button>
          )}
          {onRetry && (
            <button className={hasMistakes ? "btn-secondary" : "btn-primary"} onClick={onRetry}>
              もう一度挑戦
            </button>
          )}
          <button className={hasMistakes || onRetry ? "btn-secondary" : "btn-primary"} onClick={onBack}>
            {backLabel}
          </button>
        </div>
      </section>
      {hasMistakes && (
        <section className="quiz-end-mistakes">
          <h2>間違えた単語</h2>
          <ul className="rows">
            {mistakes.map((w) => (
              <li key={w.id}>
                <p className="word-head">
                  <b className="word-en" lang="en">
                    {w.english}
                  </b>
                  <span className="word-ja">{w.japanese}</span>
                </p>
                <p className="word-example" lang="en">
                  {w.example}
                </p>
                {w.exampleJa && <p className="word-example-ja">{w.exampleJa}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
