import { useState } from "react";
import { groupsOf } from "../data/groups";
import words from "../data/words";
import { getSettings } from "../utils/settings";
import { knownIds, saveResult } from "../utils/storage";
import { canSpeak, speak } from "../utils/speak";
import { clozeOf, makeChoices, nuanceOf } from "../utils/question";
import Result from "./Result";
import { CircleIcon, SpeakerIcon, XIcon } from "./icons";
import "./Say.css";
import "./Quiz.css";

const LABEL = {
  "en-ja": "この英単語の意味は？",
  "ja-en": "この意味の英単語は？",
  cloze: "空所に入る英単語は？",
  listen: "聞こえた英単語の意味は？",
  nuance: "この意味合いに合う英単語は？",
};

// 1 問。出題・採点・正誤の表示までを受け持つ。次の問題では key を変えて作り直す。
// free は自由練習での出題 (まだ始めていない語は、解いても復習の予定に入れない)。
// form は en-ja (英→日) / ja-en (日→英) / cloze (例文の穴埋め) / listen (音→意味) / nuance (似た語から、意味合いで選ぶ)
export default function Question({ word, form = "en-ja", free, note, onAnswer, onNext }) {
  const [nuance] = useState(() => (form === "nuance" ? nuanceOf(word, groupsOf.get(word.id), knownIds()) : null));
  const [choices] = useState(() => nuance?.choices ?? makeChoices(word, words, knownIds()));
  const [selectedId, setSelectedId] = useState(null);
  const answered = selectedId !== null;

  const wanted = form === "nuance" && !nuance ? "cloze" : form; // 似た語が足りなければ、穴埋めにする
  const cloze = wanted === "cloze" ? clozeOf(word) : null;
  // 音を出せない端末か、いま聞けないときは、文字で出す
  const [mute, setMute] = useState(!canSpeak);
  const shown = wanted === "cloze" && !cloze ? "ja-en" : wanted === "listen" && mute ? "en-ja" : wanted;
  // 話せるようになりたい人には、選ぶ前に声に出して言ってもらう
  const [sayFirst, setSayFirst] = useState(() => shown === "ja-en" && getSettings().aim === "speak");

  const handleSelect = (choice) => {
    if (answered) return;
    setSelectedId(choice.id);
    const isCorrect = choice.id === word.id;
    saveResult(word.id, isCorrect, free);
    onAnswer?.(isCorrect);
  };

  return (
    <>
      <div className="quiz-question">
        <p className="quiz-label">{LABEL[shown]}</p>
        {shown === "en-ja" && <h1 className="quiz-word">{word.english}</h1>}
        {shown === "listen" && (
          <div className="quiz-listen">
            <button className="btn-primary" onClick={() => speak(word.english)}>
              <SpeakerIcon size={22} />
              聞く
            </button>
            {!answered && (
              <button className="link" onClick={() => setMute(true)}>
                いまは聞けない（文字で出す）
              </button>
            )}
          </div>
        )}
        {shown === "ja-en" && <h1 className="quiz-word quiz-word-ja">{word.japanese}</h1>}
        {shown === "nuance" && (
          <>
            <p className="quiz-sentence-ja">「{nuance.title}」の仲間</p>
            <h1 className="quiz-word quiz-word-ja">{nuance.note}</h1>
          </>
        )}
        {shown === "cloze" && (
          <>
            <h1 className="quiz-sentence">
              {cloze[0]}
              <span className="quiz-blank" role="img" aria-label="空所" />
              {cloze[1]}
            </h1>
            <p className="quiz-sentence-ja">{word.exampleJa}</p>
          </>
        )}
        {note}
      </div>

      {sayFirst && (
        <div className="quiz-say">
          <p>選ぶ前に、英語で声に出して言ってみましょう。</p>
          <button className="btn-primary" onClick={() => setSayFirst(false)}>
            言ってみた
          </button>
        </div>
      )}

      <div className="quiz-choices" hidden={sayFirst}>
        {choices.map((choice) => {
          let className = "choice-btn";
          let icon = null;
          if (answered) {
            if (choice.id === word.id) {
              className += " correct";
              icon = <CircleIcon size={22} />;
            } else if (choice.id === selectedId) {
              className += " incorrect";
              icon = <XIcon size={22} />;
            }
          }
          return (
            <button
              key={choice.id}
              className={className}
              onClick={() => handleSelect(choice)}
              disabled={answered}
            >
              {icon}
              {shown === "en-ja" || shown === "listen" ? choice.japanese : choice.english}
            </button>
          );
        })}
      </div>

      {answered && <Result isCorrect={selectedId === word.id} correctWord={word} picked={choices.find((c) => c.id === selectedId)} toUse={["cloze", "listen", "nuance"].includes(form)} onNext={onNext} />}
    </>
  );
}
