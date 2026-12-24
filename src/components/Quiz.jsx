import { useEffect, useState, lazy, Suspense } from "react";
import { leaveRun, startRun } from "../utils/history";
import { getFind } from "../utils/settings";
import { getResults } from "../utils/storage";
import { Origins, Recall } from "./Intro";
import PathCard from "./PathCard";
import PracticeTiles from "./PracticeTiles";
import Today from "./Today";
import { ArrowIcon } from "./icons";
import LoadError from "./LoadError";
import "./Quiz.css";

// 出題には和訳や例文の入った大きいデータが要る。最初の画面を描いたあとに読んでおく
const loadSession = () => import("./QuizSession");
const QuizSession = lazy(loadSession);

// 続けている人には今日やることだけを、はじめての人には英語の成り立ちから見せる
function Home({ onStart, onFind, onPath, onReview, onOpen }) {
  // 読み物から目標を選んで来た人には、はじめてでも今日の分を先に見せる
  const [isNew] = useState(() => getResults().length === 0 && getFind() === null && !window.history.state?.goal);
  const today = <Today onStart={onStart} onReview={onReview} onStats={() => onOpen("stats")} titleAs={isNew ? "h2" : "h1"} />;
  if (!isNew) {
    return (
      <div className="quiz-start">
        {today}
        <PathCard onOpen={onPath} />
        <PracticeTiles onOpen={onOpen} />
      </div>
    );
  }
  return (
    <div className="quiz-start">
      <Origins onFind={onFind} />
      <PathCard onOpen={onPath} />
      {today}
      <PracticeTiles onOpen={onOpen} />
      <Recall />
      <a className="readings-link" href="guide/">
        <b>学ぶ前に、知っておくと楽なこと。</b>
        <span>「何語覚えればよい？」「日本人がつまずきやすい所」などの読み物があります。</span>
        <ArrowIcon size={20} />
      </a>
    </div>
  );
}

export default function Quiz({ onFind, onPath, onReview, onOpen }) {
  const [plan, setPlan] = useState(null); // 今日の分 { reviews, fresh }。中身は { id, form }

  useEffect(() => {
    const timer = setTimeout(() => loadSession().catch(() => {}), 1500);
    return () => clearTimeout(timer);
  }, []);

  if (plan === null) {
    return (
      <Home
        onFind={onFind}
        onPath={onPath}
        onReview={onReview}
        onOpen={onOpen}
        onStart={(reviews, fresh) => {
          startRun();
          window.scrollTo(0, 0);
          setPlan({ reviews, fresh });
        }}
      />
    );
  }
  return (
    <LoadError>
      <Suspense fallback={<p className="app-loading">問題を用意しています…</p>}>
        <QuizSession reviews={plan.reviews} fresh={plan.fresh} onBack={leaveRun} />
      </Suspense>
    </LoadError>
  );
}
