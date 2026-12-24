import { useEffect, useState } from "react";
import words from "../data/wordIndex";
import { EXAMS, learningOrder } from "../utils/exams";
import { cardStates, dayOf, dueIds, formFor, grammarDue, isMastered, planToday, studyDaysThisWeek } from "../utils/srs";
import { getGrammarDone, getGrammarLog, getSettings, saveGoal } from "../utils/settings";
import { getWordResults } from "../utils/storage";
import { shuffleArray } from "../utils/shuffle";
import ExamSelect from "./ExamSelect";
import { ArrowIcon, CheckIcon } from "./icons";
import "./Today.css";

function load() {
  const settings = getSettings();
  const results = getWordResults();
  const today = dayOf(Date.now());
  const states = cardStates(results);
  const order = learningOrder(words, settings.exam, settings.start);
  const { reviews, fresh } = planToday(states, order.map((w) => w.id), settings.dailyNew, today);
  return {
    today,
    settings,
    dueLeft: dueIds(states, today).length,
    grammar: grammarDue(getGrammarDone(), getGrammarLog(), today).length,
    reviews: reviews.map((id) => ({ id, form: formFor(states.get(id), settings.aim) })),
    fresh: fresh.map((id) => ({ id, form: "en-ja" })),
    total: order.length,
    started: order.filter((w) => states.has(w.id)).length,
    mastered: order.filter((w) => isMastered(states.get(w.id))).length,
    weekDays: studyDaysThisWeek(results, today),
    daysLeft: settings.examDate ? dayOf(new Date(`${settings.examDate}T00:00:00`)) - today : null,
  };
}

// ホームの「今日の分」
export default function Today({ onStart, onReview, onProgress, titleAs }) {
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
  const { dueLeft, grammar, settings, reviews, fresh, total, started, mastered, weekDays, daysLeft } = plan;
  const count = reviews.length + fresh.length;

  return (
    <section className="today" aria-labelledby="today-title">
      <div className="today-head">
        <Title id="today-title">今日の分</Title>
        <p className="today-meta">
          {[
            daysLeft !== null && daysLeft >= 0 && (daysLeft === 0 ? "今日が試験日" : `試験まで ${daysLeft} 日`),
            settings.weeklyDays > 0 && `今週 ${weekDays} / ${settings.weeklyDays} 日`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>

      <ExamSelect
        label="覚える語"
        all="全部の語"
        value={settings.exam}
        onChange={(exam) => {
          saveGoal(exam);
          setPlan(load());
        }}
      />
      {window.history.state?.goal === settings.exam && (
        <p className="today-meta">新しい単語を「{EXAMS[settings.exam].label}」だけにしました。上の欄で、いつでも戻せます。</p>
      )}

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
            ? `今日の分は終わりです。もっと解くなら、「練習」の「復習」にあと ${dueLeft} 語あります。`
            : started === total
              ? "この目標の単語は、全部学び始めています。"
              : "今日の分は終わりです。続きは明日出ます。"}
        </p>
      )}

      {grammar > 0 && (
        <button className="today-grammar" onClick={onReview}>
          文法の復習が {grammar} 項目あります
          <ArrowIcon size={16} />
        </button>
      )}

      <div className="today-progress">
        <div className="quiz-progress-bar">
          <div className="quiz-progress-fill" style={{ width: `${(started / total) * 100}%` }} />
        </div>
        <button className="today-stats" onClick={onProgress}>
          <span>
            学び始めた {started} / {total} 語 · 覚えた {mastered} 語
          </span>
          <b>
            進み具合
            <ArrowIcon size={14} />
          </b>
        </button>
      </div>
    </section>
  );
}
