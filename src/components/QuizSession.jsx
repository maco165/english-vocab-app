import { useState, lazy, Suspense } from "react";
import words from "../data/words";
import NewWords from "./NewWords";
import Question from "./Question";
import "./Quiz.css";

// 結果画面は Astryx の部品と CSS を使うので、結果を出すときに読む。
const QuizEnd = lazy(() => import("./QuizEnd"));

const byId = new Map(words.map((w) => [w.id, w]));

// 出題から結果まで。新しい単語があれば、先に見て覚えてもらう
export default function QuizSession({ reviews, fresh, free, onRetry, onBack, backLabel }) {
  const [queue] = useState(() => [...reviews, ...fresh].map(({ id, form }) => ({ word: byId.get(id), form })));
  const [phase, setPhase] = useState(fresh.length > 0 ? "study" : "playing"); // "study" | "playing" | "end"
  const [index, setIndex] = useState(0);
  const [mistakes, setMistakes] = useState([]);
  const [correctCount, setCorrectCount] = useState(0);

  const handleAnswer = (isCorrect) => {
    if (isCorrect) setCorrectCount((c) => c + 1);
    else setMistakes((m) => [...m, queue[index].word]);
  };

  const handleNext = () => {
    if (index + 1 >= queue.length) setPhase("end");
    else setIndex(index + 1);
  };

  if (phase === "study") {
    return (
      <NewWords
        words={queue.slice(reviews.length).map((q) => q.word)}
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
        <QuizEnd total={queue.length} correct={correctCount} mistakes={mistakes} free={free} onRetry={onRetry} onBack={onBack} backLabel={backLabel} />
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
      <Question key={index} word={word} form={form} free={free} onAnswer={handleAnswer} onNext={handleNext} />
    </div>
  );
}
