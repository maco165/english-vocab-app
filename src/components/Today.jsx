import { useEffect, useState } from "react";
import words from "../data/words";
import { EXAMS, learningOrder } from "../utils/exams";
import { cardStates, dayOf, dueIds, formFor, isMastered, planToday, studyDaysThisWeek } from "../utils/srs";
import { getSettings } from "../utils/settings";
import { getWordResults } from "../utils/storage";
import { shuffleArray } from "../utils/question";
import { Etymology, Ipa, WordLinks, WordTags, TechNote } from "./WordFacts";
import { ArrowIcon, CheckIcon } from "./icons";
import "./Today.css";

const byId = new Map(words.map((w) => [w.id, w]));

function load() {
  const settings = getSettings();
  const results = getWordResults();
  const today = dayOf(Date.now());
  const states = cardStates(results);
  const order = learningOrder(words, settings.exam);
  const { reviews, fresh } = planToday(states, order.map((w) => w.id), settings.dailyNew, today);
  return {
    today,
    settings,
    dueLeft: dueIds(states, today).length,
    reviews: reviews.map((id) => ({ word: byId.get(id), form: formFor(states.get(id), settings.aim) })),
    fresh: fresh.map((id) => ({ word: byId.get(id), form: "en-ja" })),
    total: order.length,
    started: order.filter((w) => states.has(w.id)).length,
    mastered: order.filter((w) => isMastered(states.get(w.id))).length,
    weekDays: studyDaysThisWeek(results, today),
    daysLeft: settings.examDate ? dayOf(new Date(`${settings.examDate}T00:00:00`)) - today : null,
  };
}

// ホームの「今日の分」
export default function Today({ onStart, titleAs }) {
  const Title = titleAs;
  const [plan, setPlan] = useState(load);
  // 開いたまま日をまたいだら、画面に戻ったときに作り直す
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) setPlan((p) => (p.today === dayOf(Date.now()) ? p : load()));
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);
  const { dueLeft, settings, reviews, fresh, total, started, mastered, weekDays, daysLeft } = plan;
  const count = reviews.length + fresh.length;
  const goal = EXAMS[settings.exam]?.label;

  return (
    <section className="today" aria-labelledby="today-title">
      <div className="today-head">
        <Title id="today-title">今日の分</Title>
        <p className="today-meta">
          {[
            goal && `目標 ${goal}`,
            daysLeft !== null && daysLeft >= 0 && (daysLeft === 0 ? "今日が試験日" : `試験まで ${daysLeft} 日`),
            settings.weeklyDays > 0 && `今週 ${weekDays} / ${settings.weeklyDays} 日`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>

      {count > 0 ? (
        <div className="today-body">
          <dl className="today-counts">
            <div>
              <dt>復習</dt>
              <dd>{reviews.length}</dd>
            </div>
            <div>
              <dt>新しい単語</dt>
              <dd>{fresh.length}</dd>
            </div>
          </dl>
          <button className="btn-primary" onClick={() => onStart(shuffleArray(reviews), fresh)}>
            はじめる
            <ArrowIcon size={18} />
          </button>
        </div>
      ) : (
        <p className="today-done">
          <CheckIcon size={20} />
          {dueLeft > 0
            ? `今日の分は終わりです。もっと解くなら、「復習」にあと ${dueLeft} 語あります。`
            : started === total
              ? "この目標の単語は、全部学び始めています。"
              : "今日の分は終わりです。続きは明日出ます。"}
        </p>
      )}

      <div className="today-progress">
        <div className="quiz-progress-bar">
          <div className="quiz-progress-fill" style={{ width: `${(started / total) * 100}%` }} />
        </div>
        <p>
          学び始めた {started} / {total} 語 · 覚えた {mastered} 語
        </p>
      </div>
    </section>
  );
}

// 新しい単語を、クイズの前に見て覚える画面
export function NewWords({ words: list, onNext }) {
  return (
    <div className="new-words">
      <div className="page-header">
        <h1>新しい単語</h1>
        <span className="page-count">{list.length} 語</span>
      </div>
      <p className="new-words-lead">ひととおり見てから、クイズで確かめます。</p>
      <ol className="new-words-items">
        {list.map((w) => (
          <li key={w.id} className="word-card new-word">
            <div className="word-head">
              <span className="word-en">{w.english}</span>
              <Ipa word={w} />
              <span className="word-ja">{w.japanese}</span>
            </div>
            <WordTags word={w} />
            <TechNote word={w} />
            <div>
              <p className="word-example">{w.example}</p>
              <p className="word-example-ja">{w.exampleJa}</p>
            </div>
            <WordLinks word={w} />
            <Etymology word={w} />
          </li>
        ))}
      </ol>
      <button className="btn-primary new-words-next" onClick={onNext}>
        クイズへ
        <ArrowIcon size={18} />
      </button>
    </div>
  );
}
