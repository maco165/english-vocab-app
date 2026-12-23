import { useEffect, useRef, useState } from "react";
import { CONTRASTS } from "../data/sounds";
import { shuffleArray } from "../utils/question";
import { ArrowIcon, CircleIcon, SpeakerIcon, XIcon } from "./icons";
import "./Sounds.css";

const LENGTH = 8;

// 1 回分の問題。組の中から選び、どちらの語を読むかを混ぜる
function makeRound(contrast) {
  const list = Array.from({ length: LENGTH }, (_, i) => contrast.pairs[i % contrast.pairs.length]);
  return shuffleArray(list).map((pair) => ({ pair, answer: Math.random() < 0.5 ? 0 : 1 }));
}

// 端末にある英語の声。はじめは空で、あとから届く端末がある
function useVoices() {
  const read = () => window.speechSynthesis?.getVoices().filter((v) => v.lang.startsWith("en")) ?? [];
  const [voices, setVoices] = useState(read);
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return undefined;
    const update = () => setVoices(read());
    synth.addEventListener("voiceschanged", update);
    return () => synth.removeEventListener("voiceschanged", update);
  }, []);
  return voices;
}

function Listening({ contrast, voices, onEnd }) {
  const [round] = useState(() => makeRound(contrast));
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState(null);
  const [right, setRight] = useState(0);
  const { pair, answer } = round[at];
  const button = useRef(null);

  const say = (word) => {
    const u = new SpeechSynthesisUtterance(word);
    // 聞き分けの練習は、いろいろな声で聞くと力が付く。問題ごとに声を変える
    if (voices.length > 0) u.voice = voices[at % voices.length];
    u.lang = u.voice?.lang ?? "en-US";
    u.rate = 0.85;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  };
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

// 音の聞き分け。端末の読み上げを使い、音声はどこにも送らない
export default function Sounds() {
  const [key, setKey] = useState(CONTRASTS[0].key);
  const [run, setRun] = useState(0); // 0 は始める前
  const [score, setScore] = useState(null);
  const voices = useVoices();
  const contrast = CONTRASTS.find((c) => c.key === key);

  if (!("speechSynthesis" in window)) {
    return (
      <div className="sounds">
        <h1>音の聞き分け</h1>
        <p>この端末のブラウザでは、読み上げが使えません。別のブラウザで開いてください。</p>
      </div>
    );
  }
  return (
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
          </button>
        ))}
      </div>
      <ul className="sounds-how">
        {contrast.how.map((h) => (
          <li key={h}>{h}</li>
        ))}
      </ul>
      {run > 0 && score === null ? (
        <Listening key={`${key}-${run}`} contrast={contrast} voices={voices} onEnd={setScore} />
      ) : (
        <div className="sounds-quiz">
          {score !== null && (
            <p className="sounds-score" role="status">
              {LENGTH} 問中 <b>{score}</b> 問 聞き分けられました。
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
        声は端末の読み上げで、{voices.length > 1 ? `${voices.length} 種類を順に使います` : "端末にある声を使います"}。機械の声なので、慣れてきたら人の声でも確かめてください。
      </p>
    </div>
  );
}
