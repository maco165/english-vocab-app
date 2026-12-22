import { progress } from "../utils/grammarGoals";
import { ArrowIcon, CheckIcon } from "./icons";
import "./GrammarGoals.css";

// どこまで分かればゴールで、いまどこか。goalKey は選んでいるゴール
export default function GrammarGoals({ goals, grammar, done, goalKey, onGoal, onOpen }) {
  const goal = goals.find((g) => g.key === goalKey);
  const now = progress(grammar, done, goal);
  const left = now.total - now.count;
  return (
    <section className="goals">
      <h2>どこまで分かれば、ゴール？</h2>
      <div className="goals-steps" role="group" aria-label="ゴールを選ぶ">
        {goals.map((g) => {
          const p = progress(grammar, done, g);
          return (
            <button key={g.key} className={p.count === p.total ? "is-reached" : undefined} aria-pressed={g.key === goalKey} onClick={() => onGoal(g.key)}>
              <b>{g.label}</b>
              <span className="goals-count">
                <strong>{p.count}</strong> / {p.total}
              </span>
              <span className="goals-bar">
                <i style={{ width: `${(p.count / p.total) * 100}%` }} />
              </span>
              <small>{p.count === p.total ? "ゴール！" : (g.exam ?? "はじめの一歩")}</small>
            </button>
          );
        })}
      </div>
      {left === 0 ? (
        <p className="goals-done">
          <CheckIcon size={20} />
          「{goal.label}」の文法 {now.total} 項目を、全部並べられました。
        </p>
      ) : (
        <div className="goals-next">
          <p>
            「{goal.label}」のゴールには、<b>あと {left} 項目</b>
          </p>
          <button className="btn-primary" onClick={() => onOpen(now.next.id)}>
            次は「{now.next.title.replace(/\s*\([^()]*\)$/, "")}」
            <ArrowIcon size={18} />
          </button>
        </div>
      )}
      <p className="goals-note">
        例文を 3 つとも正しく並べられたら、その項目は「できた」です。範囲は学習指導要領、試験は英検の公式の推奨目安（3級は中学卒業程度、2級は高校卒業程度）に合わせています。TOEIC と
        TOEFL には、文法の目安を付けていません。
      </p>
    </section>
  );
}
