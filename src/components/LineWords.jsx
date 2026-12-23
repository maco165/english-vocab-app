import { useState } from "react";
import words from "../data/words";
import { findWords } from "../utils/findWords";
import Say from "./Say";
import { Etymology, Ipa, TechNote, Tip } from "./WordFacts";

const byText = new Map(words.map((w) => [w.english.toLowerCase(), w]));

// 文に出てくる単語。押すと、意味・発音・語源・つまずきやすい点を見せる
export default function LineWords({ text }) {
  const [open, setOpen] = useState(null);
  const list = findWords(text, byText);
  if (list.length === 0) return null;
  return (
    <div className="line-words">
      <p>この文の単語（押すと、語源まで出ます）</p>
      <div className="line-words-list">
        {list.map((w) => (
          <button key={w.id} aria-expanded={open === w} onClick={() => setOpen(open === w ? null : w)}>
            <b lang="en">{w.english}</b> {w.japanese.split("、")[0]}
          </button>
        ))}
      </div>
      {open && (
        <div className="line-word">
          <p>
            <b lang="en">{open.english}</b> <Ipa word={open} /> <Say text={open.english} /> {open.japanese}
          </p>
          <TechNote word={open} />
          <Tip word={open} />
          <Etymology word={open} />
        </div>
      )}
    </div>
  );
}
