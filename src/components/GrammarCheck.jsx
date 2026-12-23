import { useState } from "react";
import { grammarPrompt } from "../utils/askAi";
import { isRightOrder, orderTask } from "../utils/grammarGoals";
import { shuffleArray } from "../utils/shuffle";
import { STAGES } from "../data/grammarStages";
import tasks from "../data/grammarTasks.json";
import AskAi from "./AskAi";
import GrammarStage from "./GrammarStage";
import Say from "./Say";
import { ArrowIcon, CheckIcon } from "./icons";
import "./GrammarGoals.css";

const byGrammar = new Map(tasks.map((t) => [t.grammar, t]));

// 例文 1 つの並べ替え。別の文に移るときは key を変えて作り直す
export function OrderQuestion({ item, no, onRight, onJudge, onNext }) {
  const [task] = useState(() => orderTask(item.examples[no]));
  const [bank] = useState(() => {
    const ids = task.words.map((_, i) => i);
    const mixed = shuffleArray(ids);
    // 混ぜた結果が正しい順なら、1 つずらす
    return isRightOrder(task, mixed.map((i) => task.words[i])) ? [...mixed.slice(1), mixed[0]] : mixed;
  });
  const [picked, setPicked] = useState([]);
  const [judged, setJudged] = useState(null); // null | true | false
  const mine = picked.map((i) => task.words[i]);

  const pick = (i) => {
    const next = [...picked, i];
    setPicked(next);
    if (next.length < bank.length) return;
    const ok = isRightOrder(task, next.map((x) => task.words[x]));
    setJudged(ok);
    onJudge?.(ok);
    if (ok) onRight?.(no);
  };

  return (
    <>
      <p className="order-ja">{task.ja}</p>
      <div className={`order-line ${judged === null ? "" : judged ? "is-right" : "is-wrong"}`} lang="en" role="group" aria-label="並べた語。押すと戻る">
        {picked.map((i) => (
          <button key={i} disabled={judged !== null} onClick={() => setPicked(picked.filter((x) => x !== i))}>
            {task.words[i]}
          </button>
        ))}
        {picked.length === 0 && <span lang="ja">下の語を、順に押してください</span>}
      </div>
      {judged === null && (
        <div className="order-bank" lang="en">
          {bank.map((i) => (
            <button key={i} disabled={picked.includes(i)} onClick={() => pick(i)}>
              {task.words[i]}
            </button>
          ))}
        </div>
      )}
      <p role="status" className="order-said">
        {judged === true && "その順です。声に出して、もう一度言ってみましょう。"}
        {judged !== null && <Say text={task.answers[0]} />}
        {judged === false && (
          <>
            正しくは <b lang="en">{task.answers[0]}</b>
          </>
        )}
      </p>
      {judged === false && (
        <div className="order-actions">
          <button
            className="btn-secondary"
            onClick={() => {
              setPicked([]);
              setJudged(null);
            }}
          >
            もう一度並べる
          </button>
          <AskAi text={grammarPrompt(item, { ja: task.ja, mine: mine.join(" "), right: task.answers[0] })} />
        </div>
      )}
      {judged === true && (
        <button className="btn-primary" onClick={onNext}>
          次へ
          <ArrowIcon size={18} />
        </button>
      )}
    </>
  );
}

// 1 回の練習で通る問題。気づく → 形を選ぶ → 並べる (まだの文だけ) → 間違いを直す → 自分で言う
function makeSteps(item, left) {
  const t = byGrammar.get(item.id);
  return [
    { stage: "notice", task: t.notice },
    ...t.choose.map((task) => ({ stage: "choose", task })),
    ...left.map((no) => ({ stage: "order", no })),
    { stage: "fix", task: t.fix },
    { stage: "say", task: t.say },
  ];
}

// 文法 1 項目の練習。例文を 3 つとも並べられたら「できた」。children (例文など) は、答えが見えないよう練習の間は隠す
export default function GrammarCheck({ item, doneNos, onRight, onFinish, children }) {
  const all = item.examples.map((_, i) => i);
  const left = all.filter((i) => !doneNos.includes(i));
  const [steps, setSteps] = useState(null); // null は始める前
  const [at, setAt] = useState(0);
  const now = steps?.[at];
  const start = () => {
    setSteps(makeSteps(item, left.length > 0 ? left : all));
    setAt(0);
  };

  if (!now) {
    return (
      <>
        {left.length === 0 ? (
          <div className="check is-done">
            <p>
              <CheckIcon size={20} />
              この項目は、できました。
            </p>
            <div className="order-actions">
              <button className="btn-primary" onClick={onFinish}>
                次の項目へ
                <ArrowIcon size={18} />
              </button>
              <button className="btn-secondary" onClick={start}>
                もう一度
              </button>
            </div>
          </div>
        ) : (
          <button className="btn-primary check-start" onClick={start}>
            練習する（5 つの工程）
            <ArrowIcon size={18} />
          </button>
        )}
        {children}
      </>
    );
  }
  const next = () => setAt(at + 1);
  return (
    <div className="check">
      <ol className="stages" aria-label="練習の工程">
        {STAGES.map(([key, label]) => (
          <li key={key} aria-current={key === now.stage ? "step" : undefined}>
            {label}
          </li>
        ))}
      </ol>
      {now.stage === "order" ? (
        <OrderQuestion key={at} item={item} no={now.no} onRight={onRight} onNext={next} />
      ) : (
        <GrammarStage key={at} stage={now.stage} task={now.task} onJudge={() => {}} onNext={next} />
      )}
      <button className="check-stop" onClick={() => setSteps(null)}>
        例文に戻る
      </button>
    </div>
  );
}
