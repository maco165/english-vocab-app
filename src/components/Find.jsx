import { useEffect, useRef, useState } from "react";
import { FREQUENCY, QUESTIONS, WALLS } from "../data/find";
import { sentencePrompt } from "../utils/askAi";
import { useKept } from "../utils/history";
import { saveFind } from "../utils/settings";
import AskAi from "./AskAi";
import Scene from "./Scene";
import Tape from "./Tape";
import { ArrowIcon } from "./icons";
import "./Find.css";

// 文。look で、本当の動詞・隠すかたまり・説明のかたまりを見せ分ける
function Sentence({ parts, look }) {
  const style = (role) => {
    if (role === "verb") return ["verb", "hide", "all"].includes(look) ? "is-verb" : "";
    if (role === "chunk") return look === "hide" ? "is-hidden" : ["chunk", "all"].includes(look) ? "is-chunk" : "";
    return "";
  };
  return (
    <h1 className="find-sentence" lang="en">
      {parts.map(([text, role], i) => (
        <span key={i}>
          {i > 0 && " "}
          <span className={style(role)}>{text}</span>
        </span>
      ))}
    </h1>
  );
}

function Frequency() {
  return (
    <div className="find-freq">
      {FREQUENCY.map(([name, n]) => (
        <div key={name}>
          <div className="find-dots" role="img" aria-label={`${name}では 100 文のうち約 ${n} 文`}>
            {Array.from({ length: 100 }, (_, i) => (
              <i key={i} className={i < n ? "on" : ""} style={{ animationDelay: `${0.3 + i * 0.13}s` }} />
            ))}
          </div>
          <b>{name}</b>
          <span>
            100 文のうち約 <strong>{n}</strong> 文
          </span>
        </div>
      ))}
    </div>
  );
}

// 読み違いの絵から始めて、解説を最後まで自動で流す
function Tell({ question, picked, onNext }) {
  const [beat, setBeat] = useState(0);
  const { tell, pics, right, parts } = question;
  const now = tell[beat];
  const last = beat === tell.length - 1;

  useEffect(() => {
    if (last) return undefined;
    const timer = setTimeout(() => setBeat(beat + 1), now.sec * 1000);
    return () => clearTimeout(timer);
  }, [beat, last, now.sec]);

  const fixed = tell.slice(0, beat + 1).some((t) => t.act === "fix");
  return (
    <>
      <Sentence parts={parts} look={now.look} />
      <div className={`find-stage ${fixed ? "is-right" : "is-yours"}`}>
        {now.act === "freq" ? <Frequency /> : <Scene pic={pics[fixed ? right : picked]} />}
      </div>
      <div className="find-beats" aria-hidden="true">
        {tell.map((t, i) => (
          <i key={i} className={i < beat ? "done" : i === beat ? "now" : ""} style={{ flexGrow: t.sec }}>
            <span style={{ animationDuration: `${t.sec}s` }} />
          </i>
        ))}
      </div>
      <p key={beat} className="find-say" role="status">
        {now.text}
      </p>
      <button className="btn-primary find-wide" onClick={onNext}>
        次へ
        <ArrowIcon size={18} />
      </button>
      <button className="find-link" onClick={() => setBeat(0)}>
        もう一度見る
      </button>
      <AskAi text={sentencePrompt(parts.map((p) => p[0]).join(" "), WALLS.find((w) => w.key === question.wall).name)} />
    </>
  );
}

// 知らない単語を押してもらう
function PickWords({ parts, onDone, onBack }) {
  const words = parts.map((p) => p[0]).join(" ").split(" ");
  const [on, setOn] = useState([]);
  const toggle = (i) => setOn(on.includes(i) ? on.filter((x) => x !== i) : [...on, i]);
  return (
    <>
      <p className="find-lead">知らない単語を押してください。</p>
      <p className="find-sentence find-words" lang="en">
        {words.map((w, i) => (
          <button key={i} aria-pressed={on.includes(i)} onClick={() => toggle(i)}>
            {w}
          </button>
        ))}
      </p>
      <button
        className="btn-primary find-wide"
        disabled={on.length === 0}
        onClick={() => onDone(on.map((i) => words[i].replace(/\W/g, "")))}
      >
        この単語が分からない
      </button>
      <button className="find-link" onClick={onBack}>
        絵を選ぶ画面に戻る
      </button>
    </>
  );
}

function Result({ found, unknown, onGrammar, onHome, onRetry }) {
  const first = WALLS.find((w) => found[w.key]);
  return (
    <>
      <h1 className="find-title">{first ? "ここから始めましょう。" : "この 3 つでは、詰まっていません。"}</h1>
      <Tape marks={["いま", "ここまで来た", first ? "次はここ" : "次は長い文"]} to={2} />
      <ul className="find-map">
        {WALLS.map((w, i) => {
          const state = found[w.key];
          return (
            <li key={w.key} className={state ? "is-wall" : state === false ? "is-clear" : ""} style={{ animationDelay: `${0.4 + i * 0.35}s` }}>
              <b>{w.name}</b>
              <span>
                {state ? (w.key === "word" ? unknown.join("、") : "ここで詰まっていそう") : state === false ? "読めている" : "まだ見ていない"}
              </span>
              <small>{w.hint}</small>
            </li>
          );
        })}
      </ul>
      <section className="find-next">
        <h2>{first ? `次は: ${first.name}` : "次は: 今日の単語"}</h2>
        <p>{first ? "一度に全部はやりません。ほかは、今は気にしなくて大丈夫です。" : "新しい単語を、今日の分だけ進めましょう。"}</p>
        {first?.next && (
          <button className="btn-primary find-wide" onClick={() => onGrammar(first.next)}>
            この形を文法集で見る
            <ArrowIcon size={18} />
          </button>
        )}
        <button className={`${first?.next ? "btn-secondary" : "btn-primary"} find-wide`} onClick={onHome}>
          今日の単語へ
        </button>
        <p className="find-note">3 問だけで見た目安です。たまたまの間違いもあります。</p>
      </section>
      <button className="find-link" onClick={onRetry}>
        もう一度見つける
      </button>
    </>
  );
}

export default function Find({ onGrammar, onHome }) {
  // 何問目か (index)、詰まる所 → 詰まった (true) / 読めた (false) (found)、知らないと答えた語 (unknown)
  const [{ index, found, unknown }, keep] = useKept({ index: 0, found: {}, unknown: [] });
  const [mode, setMode] = useState("ask"); // ask | tell | right | words
  const [picked, setPicked] = useState(null);
  const top = useRef(null);
  const question = QUESTIONS[index];

  useEffect(() => {
    window.scrollTo(0, 0);
    top.current?.focus({ preventScroll: true });
  }, [index, mode]);

  const next = (result) => {
    const all = { ...found, ...result };
    if (index + 1 === QUESTIONS.length && !("word" in all)) all.word = false;
    if (index + 1 === QUESTIONS.length) saveFind(WALLS.filter((w) => all[w.key]).map((w) => w.key));
    keep({ index: index + 1, found: all });
    setMode("ask");
  };
  const pick = (i) => {
    setPicked(i);
    setMode(i === question.right ? "right" : "tell");
  };

  if (!question) {
    return (
      <div className="find" ref={top} tabIndex={-1}>
        <Result
          found={found}
          unknown={unknown}
          onGrammar={onGrammar}
          onHome={onHome}
          onRetry={() => keep({ index: 0, found: {}, unknown: [] })}
        />
      </div>
    );
  }

  return (
    <div className="find" ref={top} tabIndex={-1}>
      <div className="find-steps" role="img" aria-label={`${QUESTIONS.length} 問中 ${index + 1} 問目`}>
        {QUESTIONS.map((_, i) => (
          <i key={i} className={i <= index ? "on" : ""} />
        ))}
      </div>

      {mode === "ask" && (
        <>
          <p className="find-lead">この文に合う絵は、どれ？</p>
          <Sentence parts={question.parts} />
          <div className="find-pics">
            {question.pics.map((pic, i) => (
              <button key={i} onClick={() => pick(i)}>
                <Scene pic={pic} />
              </button>
            ))}
          </div>
          <button className="find-link" onClick={() => setMode("words")}>
            知らない単語がある
          </button>
        </>
      )}

      {mode === "words" && (
        <PickWords
          parts={question.parts}
          onBack={() => setMode("ask")}
          onDone={(words) => {
            keep({ unknown: [...new Set([...unknown, ...words])] });
            next({ word: true });
          }}
        />
      )}

      {mode === "right" && (
        <>
          <Sentence parts={question.parts} look="all" />
          <div className="find-stage is-right">
            <Scene pic={question.pics[question.right]} />
          </div>
          <p className="find-say" role="status">
            その場面です。ここでは詰まっていません。
          </p>
          <button className="btn-primary find-wide" onClick={() => next({ [question.wall]: false })}>
            次へ
            <ArrowIcon size={18} />
          </button>
        </>
      )}

      {mode === "tell" && <Tell question={question} picked={picked} onNext={() => next({ [question.wall]: true })} />}
    </div>
  );
}
