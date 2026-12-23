import { useState } from "react";
import { practicePrompt, wordPrompt } from "../utils/askAi";
import { knownIds } from "../utils/storage";
import AskAi from "./AskAi";
import Say from "./Say";
import { ArrowIcon, CircleIcon, XIcon } from "./icons";
import { Groups, Senses } from "./Meaning";
import { Etymology, Ipa, WordLinks, WordTags, TechNote, Tip } from "./WordFacts";
import "./Result.css";

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Wrap words in the example that start with the target word (case-insensitive).
function highlightWord(sentence, word) {
  if (!sentence || !word) return sentence;
  const pattern = new RegExp(`\\b(${escapeRegExp(word)}[a-zA-Z]*)`, "gi");
  const parts = sentence.split(pattern);
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="hl">
        {part}
      </span>
    ) : (
      part
    )
  );
}

// toUse は、もう定着してきた語か。正解なら、自分のことを 1 文言う所まで進めてもらう
export default function Result({ isCorrect, correctWord, picked, toUse, onNext }) {
  // 間違えて選んだ語は、まだ正解していなくても並べる。違いを見せたいのは、その 2 つなので
  const [known] = useState(() => (picked ? knownIds().add(picked.id) : knownIds()));
  const using = isCorrect && toUse;
  return (
    <div className={`result ${isCorrect ? "result-correct" : "result-incorrect"}`}>
      <div className="result-head">
        <span className="result-icon">
          {isCorrect ? <CircleIcon size={22} /> : <XIcon size={22} />}
        </span>
        <div className="result-head-text">
          <p className="result-title">
            {isCorrect ? "正解！" : "おしい、不正解"}
          </p>
          <p className="result-answer">
            正解は <strong>{correctWord.english}</strong> <Ipa word={correctWord} /> <Say text={correctWord.english} /> ＝ {correctWord.japanese}
          </p>
        </div>
      </div>
      <div className="example-box">
        <Senses word={correctWord} mark={highlightWord} />
      </div>
      <WordTags word={correctWord} />
      <TechNote word={correctWord} />
      <Tip word={correctWord} />
      <Groups word={correctWord} known={known} />
      <WordLinks word={correctWord} known={known} />
      <Etymology word={correctWord} known={known} />
      {using && (
        <p className="result-use">
          <b>使ってみる</b> <span lang="en">{correctWord.english}</span> で、自分のことを 1 文、声に出して言ってみましょう。
        </p>
      )}
      <div className="result-actions">
        {using ? (
          <AskAi text={practicePrompt(correctWord)} label="AI に直してもらう" />
        ) : (
          <AskAi text={wordPrompt(correctWord, isCorrect ? null : picked)} />
        )}
        <button className="btn-primary next-btn" onClick={onNext}>
          次の問題へ
          <ArrowIcon size={18} />
        </button>
      </div>
    </div>
  );
}
