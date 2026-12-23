import { useState } from "react";
import { sayPrompt } from "../utils/askAi";
import AskAi from "./AskAi";
import Say from "./Say";
import { ArrowIcon, CircleIcon, XIcon } from "./icons";
import "./GrammarGoals.css";

function Next({ onNext }) {
  return (
    <button className="btn-primary" onClick={onNext}>
      次へ
      <ArrowIcon size={18} />
    </button>
  );
}

// 気づく・形を選ぶ。3 択で、答えると理由を見せる
function ChoiceStage({ task, onJudge, onNext }) {
  const [picked, setPicked] = useState(null);
  const blank = task.en.includes("___");
  const [before, after] = task.en.split("___");
  return (
    <>
      <p className="stage-en" lang="en">
        {blank ? (
          <>
            {before}
            <span className="stage-blank">{picked === null ? "\u00a0" : task.choices[task.answer]}</span>
            {after}
          </>
        ) : (
          task.en
        )}
        {(!blank || picked !== null) && <Say text={task.en.replace("___", task.choices[task.answer])} />}
      </p>
      <p>{blank ? task.ja : <b>{task.q}</b>}</p>
      <div className="stage-choices" lang={blank ? "en" : undefined}>
        {task.choices.map((c, i) => (
          <button
            key={c}
            className={picked === null ? undefined : i === task.answer ? "is-right" : i === picked ? "is-wrong" : undefined}
            disabled={picked !== null}
            onClick={() => {
              setPicked(i);
              onJudge(i === task.answer);
            }}
          >
            {picked !== null && i === task.answer && <CircleIcon size={16} />}
            {picked === i && i !== task.answer && <XIcon size={16} />}
            {c}
          </button>
        ))}
      </div>
      <p role="status" className="stage-why">
        {picked !== null && task.why}
      </p>
      {picked !== null && <Next onNext={onNext} />}
    </>
  );
}

// 間違いを直す。どこが間違っているかを押すと、直した文を見せる
function FixStage({ task, onJudge, onNext }) {
  const [picked, setPicked] = useState(null);
  const right = task.parts.map((p, i) => (i === task.bad ? task.right : p)).filter(Boolean).join(" ");
  return (
    <>
      <p>
        <b>間違いが 1 つあります。どこですか？</b>
      </p>
      <p>{task.ja}</p>
      <div className="stage-parts" lang="en">
        {task.parts.map((p, i) => (
          <button
            key={i}
            className={picked === null ? undefined : i === task.bad ? "is-bad" : i === picked ? "is-wrong" : undefined}
            disabled={picked !== null}
            onClick={() => {
              setPicked(i);
              onJudge(i === task.bad);
            }}
          >
            {p}
          </button>
        ))}
      </div>
      <div role="status">
        {picked !== null && (
          <>
            <p>
              {picked === task.bad ? "そこです。" : "間違いは、赤い所でした。"} 正しくは{" "}
              <b lang="en" className="stage-answer">
                {right}
              </b>{" "}
              <Say text={right} />
            </p>
            <p className="stage-why">{task.why}</p>
          </>
        )}
      </div>
      {picked !== null && <Next onNext={onNext} />}
    </>
  );
}

// 自分で言う。声に出してから答えを見て、言えたかを自分で決める
function SayStage({ task, onJudge, onNext }) {
  const [open, setOpen] = useState(false);
  const judge = (ok) => {
    onJudge(ok);
    onNext();
  };
  return (
    <>
      <p>英語で、声に出して言ってみましょう。</p>
      <p className="order-ja">{task.ja}</p>
      {open ? (
        <div role="status">
          <p className="stage-en" lang="en">
            {task.en} <Say text={task.en} />
          </p>
          {task.also.length > 0 && (
            <p className="stage-why">
              ほかの言い方:{" "}
              {task.also.map((a, i) => (
                <span key={a} lang="en">
                  {i > 0 && " / "}
                  {a}
                </span>
              ))}
            </p>
          )}
          <div className="order-actions">
            <button className="btn-primary" onClick={() => judge(true)}>
              言えた
            </button>
            <button className="btn-secondary" onClick={() => judge(false)}>
              言えなかった
            </button>
            <AskAi text={sayPrompt(task)} />
          </div>
        </div>
      ) : (
        <>
          <p className="stage-why">手がかり: {task.hint}</p>
          <button className="btn-primary" onClick={() => setOpen(true)}>
            言ってみた。答えを見る
          </button>
        </>
      )}
    </>
  );
}

export default function GrammarStage({ stage, task, onJudge, onNext }) {
  const View = stage === "fix" ? FixStage : stage === "say" ? SayStage : ChoiceStage;
  return <View task={task} onJudge={onJudge} onNext={onNext} />;
}
