import { lazy, Suspense, useEffect, useState } from "react";
import grammar from "../data/grammar";
import { shortTitle } from "../data/grammarRoles";
import { sentencePrompt } from "../utils/askAi";
import { SPEED_CHOICES } from "../utils/backup";
import { getSettings } from "../utils/settings";
import { canSpeak, setSpeed, speak, stopSpeaking } from "../utils/speak";
import AskAi from "./AskAi";
import Breakdown from "./Breakdown";
import Say from "./Say";
import { voiceOf } from "../utils/voice";
import { ArrowIcon, CheckIcon, CircleIcon, SpeakerIcon, XIcon } from "./icons";
import "./Reader.css";

// 単語のデータは大きいので、文を開いたときに読む
const LineWords = lazy(() => import("./LineWords"));

const byId = new Map(grammar.map((g) => [g.id, g]));

function Line({ line, voice, hidden }) {
  const [open, setOpen] = useState(false);
  const [trail, setTrail] = useState(null); // 分解を開いているときの、たどってきた文法
  const g = line.grammar ? byId.get(line.grammar) : null;
  return (
    <li className={open ? "is-open" : undefined}>
      <div className="reader-line">
        {line.who && <span className={`reader-who is-${line.who}`}>{line.who}</span>}
        <button aria-expanded={open} onClick={() => setOpen(!open)}>
          {hidden && !open ? <span className="reader-hidden">（押すと文字が出ます）</span> : <span lang="en">{line.en}</span>}
        </button>
        <Say text={line.en} label="この文" voice={voice} />
      </div>
      {open && (
        <div className="reader-help">
          <p className="reader-ja">{line.ja}</p>
          {line.note && <p>{line.note}</p>}
          <div className="reader-more">
            {g && (
              <button className="btn-secondary" onClick={() => setTrail(trail ? null : [g.id])}>
                {trail ? "閉じる" : `鍵は「${shortTitle(g)}」。分解して見る`}
              </button>
            )}
            <AskAi text={sentencePrompt(line.en, g ? shortTitle(g) : "この文の意味")} />
          </div>
          <Suspense fallback={null}>
            <LineWords text={line.en} />
          </Suspense>
          {trail && <Breakdown trail={trail} onTrail={setTrail} />}
        </div>
      )}
    </li>
  );
}

function Quiz({ questions, onEnd }) {
  const [picked, setPicked] = useState(() => questions.map(() => null));
  const right = questions.filter((q, i) => picked[i] === q.answer).length;
  const pick = (i, c) => {
    const next = picked.map((p, k) => (k === i ? c : p));
    setPicked(next);
    if (next.every((p) => p !== null)) onEnd(questions.filter((q, k) => next[k] === q.answer).length);
  };
  return (
    <ol className="reader-quiz">
      {questions.map((q, i) => (
        <li key={q.q}>
          <p lang={q.en ? "en" : undefined} className={q.en ? "reader-quote" : undefined}>
            {q.q}
          </p>
          <div className="reader-choices">
            {q.choices.map((c, k) => (
              <button
                key={c}
                className={picked[i] === null ? undefined : k === q.answer ? "is-right" : k === picked[i] ? "is-wrong" : undefined}
                disabled={picked[i] !== null}
                onClick={() => pick(i, k)}
              >
                {picked[i] !== null && k === q.answer && <CircleIcon size={16} />}
                {picked[i] === k && k !== q.answer && <XIcon size={16} />}
                {c}
              </button>
            ))}
          </div>
          {picked[i] !== null && <p className="reader-why">{q.why}</p>}
        </li>
      ))}
      {picked.every((p) => p !== null) && (
        <li className="reader-score" role="status">
          <CheckIcon size={20} /> {questions.length} 問中 {right} 問 正解です。
        </li>
      )}
    </ol>
  );
}

// 読み上げの速さ。選んだ速さは、ほかの画面の「聞く」にも効く
function Speed() {
  const [speed, choose] = useState(() => getSettings().speed);
  return (
    <div className="reader-speed" role="group" aria-label="読み上げの速さ">
      <span>速さ</span>
      {SPEED_CHOICES.map(([value, label]) => (
        <button
          key={value}
          className={`category-btn ${value === speed ? "active" : ""}`}
          aria-pressed={value === speed}
          onClick={() => {
            choose(value);
            setSpeed(value);
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

// 文章か会話を読み、問いに答える。1 文ずつ押すと、訳と手がかりが出る
// voice は、会話でない文章を読む声。translate は「どう訳せる？」の問題
export default function Reader({ title, kind, lines, questions, translate = [], voice = 0, onEnd, children }) {
  const [ended, setEnded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [hidden, setHidden] = useState(false); // 文字を隠して、耳だけで聞く
  const voiceFor = (line) => (line.who ? voiceOf(line.who) : voice);
  useEffect(() => stopSpeaking, []); // ほかの画面へ移ったら、読み上げを止める

  const playFrom = (i) => {
    if (i >= lines.length) return setPlaying(false);
    return speak(lines[i].en, { voice: voiceFor(lines[i]), onEnd: () => playFrom(i + 1) });
  };
  const toggle = () => {
    if (playing) stopSpeaking();
    else playFrom(0);
    setPlaying(!playing);
  };
  return (
    <article className="reader">
      <header>
        <h1>{title}</h1>
        <p>{kind}</p>
      </header>
      {canSpeak && (
        <div className="reader-play">
          <button className="btn-secondary" onClick={toggle}>
            <SpeakerIcon size={18} />
            {playing ? "止める" : "通して聞く"}
          </button>
          <button className="btn-secondary" aria-pressed={hidden} onClick={() => setHidden(!hidden)}>
            {hidden ? "文字を出す" : "文字を隠して聞く"}
          </button>
          <Speed />
        </div>
      )}
      <ol className="reader-lines">
        {lines.map((line, i) => (
          <Line key={i} line={line} voice={voiceFor(line)} hidden={hidden} />
        ))}
      </ol>
      <p className="reader-tip">分からない文を押すと、訳と手がかりが出ます。</p>
      <h2>{lines[0].who ? "なんと言っている？" : "読めたか、確かめる"}</h2>
      <Quiz
        questions={questions}
        onEnd={(right) => {
          setEnded(true);
          onEnd(right);
        }}
      />
      {translate.length > 0 && (
        <>
          <h2>どう訳せる？</h2>
          <Quiz questions={translate.map((t) => ({ ...t, q: lines[t.line].en, en: true }))} onEnd={() => {}} />
        </>
      )}
      {children?.(ended)}
    </article>
  );
}

export function BackButton({ onClick, children }) {
  return (
    <button className="reader-back" onClick={onClick}>
      <ArrowIcon size={16} /> {children}
    </button>
  );
}
