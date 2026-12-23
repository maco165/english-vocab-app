import { useState } from "react";
import grammar from "../data/grammar";
import tasks from "../data/grammarTasks.json";
import { shortTitle } from "../data/grammarRoles";
import { addGrammarResult, getGrammarDone, getGrammarLog } from "../utils/settings";
import { dayOf, grammarDue, grammarForm } from "../utils/srs";
import { OrderQuestion } from "./GrammarCheck";
import GrammarStage from "./GrammarStage";
import { ArrowIcon, CheckIcon } from "./icons";
import "./GrammarGoals.css";

const byId = new Map(grammar.map((g) => [g.id, g]));
const byGrammar = new Map(tasks.map((t) => [t.grammar, t]));
const AT_ONCE = 5; // 溜まっていても、1 度に出すのはここまで

// 文法の復習。工程に合わせた 1 問に答え、合えば次の復習まで間隔が延びる
export default function GrammarReview({ onDone }) {
  const [queue] = useState(() =>
    grammarDue(getGrammarDone(), getGrammarLog(), dayOf(Date.now()))
      .filter(({ id }) => byId.has(id))
      .slice(0, AT_ONCE)
      .map(({ id, stage }) => {
        const form = grammarForm(stage);
        const task = byGrammar.get(id)[form];
        return {
          item: byId.get(id),
          form,
          no: Math.floor(Math.random() * byId.get(id).examples.length),
          task: Array.isArray(task) ? task[Math.floor(Math.random() * task.length)] : task,
        };
      })
  );
  const [at, setAt] = useState(0);
  const [judged, setJudged] = useState(false); // この問題を、もう記録したか
  const now = queue[at];

  if (!now) {
    return (
      <div className="check is-done">
        <p>
          <CheckIcon size={20} />
          文法の復習は、ここまでです。
        </p>
        <button className="btn-secondary" onClick={onDone}>
          閉じる
        </button>
      </div>
    );
  }
  const next = () => {
    setAt(at + 1);
    setJudged(false);
  };
  // やり直して合っても、最初の答えだけを記録する
  const judge = (ok) => {
    if (!judged) addGrammarResult(now.item.id, ok);
    setJudged(true);
  };
  return (
    <div className="check">
      <p className="check-title">
        <b>{shortTitle(now.item)}</b>
        <span>
          {at + 1} / {queue.length}
        </span>
      </p>
      {now.form === "order" ? (
        <OrderQuestion key={at} item={now.item} no={now.no} onJudge={judge} onNext={next} />
      ) : (
        <GrammarStage key={at} stage={now.form} task={now.task} onJudge={judge} onNext={next} />
      )}
      {judged && now.form === "order" && (
        <button className="check-stop" onClick={next}>
          次の文法へ
          <ArrowIcon size={14} />
        </button>
      )}
    </div>
  );
}
