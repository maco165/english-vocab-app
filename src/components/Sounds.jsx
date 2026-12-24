import { useRef, useState } from "react";
import { mouth, MOUTH_BOX } from "../data/mouths";
import { CONTRASTS, voicesFor } from "../data/sounds";
import { addSounds, getPractice } from "../utils/practice";
import { shuffleArray } from "../utils/shuffle";
import { canSpeak, hasAudio, speak } from "../utils/speak";
import PracticeSwitch from "./PracticeSwitch";
import { ArrowIcon, CircleIcon, SpeakerIcon, XIcon } from "./icons";
import "../mouth.css";
import "./Sounds.css";

const LENGTH = 8;

// 横から見た口の図
function Mouth({ sound }) {
  return (
    <svg viewBox={MOUTH_BOX} aria-hidden="true">
      {mouth(sound).map((p) => (
        <path key={p.kind + p.d} className={`m-${p.kind}`} d={p.d} transform={`translate(${p.x} ${p.y})`} />
      ))}
    </svg>
  );
}

// 1 回分の問題。組の中から選び、どちらの語を読むかを混ぜる
function makeRound(contrast) {
  const list = Array.from({ length: LENGTH }, (_, i) => contrast.pairs[i % contrast.pairs.length]);
  return shuffleArray(list).map((pair) => ({ pair, answer: Math.random() < 0.5 ? 0 : 1 }));
}

function Listening({ contrast, onEnd }) {
  const [round] = useState(() => makeRound(contrast));
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState(null);
  const [right, setRight] = useState(0);
  const { pair, answer } = round[at];
  const button = useRef(null);

  // 聞き分けの練習は、いろいろな声で聞くと力が付く。問題ごとに、その組で使う声を変える
  const voices = voicesFor(pair);
  const say = (word) => speak(word, { voice: voices[at % voices.length], rate: 0.85 });
  const pick = (i) => {
    setPicked(i);
    if (i === answer) setRight(right + 1);
  };
  const next = () => {
    if (at + 1 === LENGTH) return onEnd(right);
    setPicked(null);
    setAt(at + 1);
    button.current?.focus();
  };

  return (
    <div className="sounds-quiz">
      <p className="sounds-count">
        {at + 1} / {LENGTH}
      </p>
      <button ref={button} className="btn-primary" onClick={() => say(pair[answer])}>
        <SpeakerIcon size={22} />
        聞く
      </button>
      <p>どちらに聞こえましたか？</p>
      <div className="sounds-choices" lang="en">
        {pair.map((word, i) => (
          <button
            key={word}
            className={picked === null ? undefined : i === answer ? "is-right" : i === picked ? "is-wrong" : undefined}
            disabled={picked !== null}
            onClick={() => pick(i)}
          >
            {picked !== null && i === answer && <CircleIcon size={20} />}
            {picked === i && i !== answer && <XIcon size={20} />}
            {word}
          </button>
        ))}
      </div>
      <div className="sounds-after" role="status">
        {picked !== null && (
          <>
            <p>{picked === answer ? "そのとおりです。" : `読んだのは ${pair[answer]} でした。`} 2 つを聞き比べてみましょう。</p>
            <div className="sounds-buttons">
              {pair.map((word) => (
                <button key={word} className="btn-secondary" lang="en" onClick={() => say(word)}>
                  <SpeakerIcon size={16} />
                  {word}
                </button>
              ))}
            </div>
            <button className="btn-primary" onClick={next}>
              次へ
              <ArrowIcon size={18} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// 音の聞き分け。作った音声 (無ければ端末の読み上げ) を使い、音声はどこにも送らない
export default function Sounds({ onOpen }) {
  const [key, setKey] = useState(CONTRASTS[0].key);
  const [run, setRun] = useState(0); // 0 は始める前
  const [score, setScore] = useState(null);
  const [best, setBest] = useState(() => getPractice().sounds); // 組ごとの、これまでの最高点
  const contrast = CONTRASTS.find((c) => c.key === key);

  const end = (right) => {
    addSounds(key, right);
    setBest(getPractice().sounds);
    setScore(right);
  };

  if (!canSpeak) {
    return (
      <>
        <PracticeSwitch page="sounds" onOpen={onOpen} />
        <div className="sounds">
          <h1>音の聞き分け</h1>
          <p>この端末のブラウザでは、読み上げが使えません。別のブラウザで開いてください。</p>
        </div>
      </>
    );
  }
  return (
    <>
      <PracticeSwitch page="sounds" onOpen={onOpen} />
      <div className="sounds">
        <h1>音の聞き分け</h1>
        <p>
          聞こえたほうを選びます。上から順に、取り違えると通じにくい音です。
          <a href="pronunciation/">発音の進め方と、もとになった論文</a>
        </p>
        <div className="filter-row" role="group" aria-label="練習する音">
          {CONTRASTS.map((c) => (
            <button
              key={c.key}
              className={`category-btn ${c.key === key ? "active" : ""}`}
              aria-pressed={c.key === key}
              onClick={() => {
                setKey(c.key);
                setRun(0);
                setScore(null);
              }}
            >
              {c.label}
              {c.key in best && <small>{best[c.key]} / {LENGTH}</small>}
            </button>
          ))}
        </div>
        <div className="sounds-how">
          <div className="mouths">
            {contrast.how.map((h, i) => (
              <figure key={h}>
                <Mouth sound={contrast.mouths[i]} />
                <figcaption>{h}</figcaption>
              </figure>
            ))}
          </div>
          <p className="mouth-key">
            <span>触れる所</span>
            <span className="is-air">息の通り道・口の開き</span>
          </p>
        </div>
        {run > 0 && score === null ? (
          <Listening key={`${key}-${run}`} contrast={contrast} onEnd={end} />
        ) : (
          <div className="sounds-quiz">
            {score !== null && (
              <p className="sounds-score" role="status">
                {LENGTH} 問中 <b>{score}</b> 問 聞き分けられました。
                {best[key] > score && `これまでの最高は ${best[key]} 問です。`}
              </p>
            )}
            <button
              className="btn-primary"
              onClick={() => {
                setScore(null);
                setRun(run + 1);
              }}
            >
              {score === null ? "始める" : "もう一度"}（{LENGTH} 問）
            </button>
          </div>
        )}
        <p className="sounds-note">
          {hasAudio(contrast.pairs[0][0], voicesFor(contrast.pairs[0])[0])
            ? "アメリカとイギリスの、男女 4 人の声のうち、2 語の違いがはっきり聞こえる声を使います。どれも合成した声なので、慣れてきたら人の声でも確かめてください。"
            : "声は端末の読み上げです。慣れてきたら、人の声でも確かめてください。"}
        </p>
      </div>
    </>
  );
}
