import { useState } from "react";
import notes from "../data/linePhrases.json";
import words from "../data/words";
import { findItems } from "../utils/findWords";
import Say from "./Say";
import { Etymology, Ipa, TechNote, Tip } from "./WordFacts";

const byText = new Map(words.map((w) => [w.english.toLowerCase(), w]));

function Word({ word, ja = word.japanese }) {
  return (
    <div className="line-word">
      <p>
        <b lang="en">{word.english}</b> <Ipa word={word} /> <Say text={word.english} /> <span>{ja}</span>
      </p>
      <TechNote word={word} />
      <Tip word={word} />
      <Etymology word={word} />
    </div>
  );
}

function Chips({ list, open, onOpen }) {
  return (
    <div className="line-words-list">
      {list.map(({ key, text, ja }) => (
        <button key={key} aria-expanded={open === key} onClick={() => onOpen(open === key ? null : key)}>
          <b lang="en">{text}</b> {ja}
        </button>
      ))}
    </div>
  );
}

// 分けると意味が変わる言い方 (excuse me)。押すと、その中の語も見られる
function Phrase({ phrase, ja, words: inside }) {
  const [open, setOpen] = useState(null);
  const word = inside.find((w) => w.id === open);
  return (
    <div className="line-word">
      <p>
        <b lang="en">{phrase}</b> <Say text={phrase} /> <span>{ja}</span>
      </p>
      {inside.length > 0 && (
        <>
          <p className="line-word-note">ひとまとまりで覚える言い方です。中の語は、こういう意味です。</p>
          <Chips list={inside.map((w) => ({ key: w.id, text: w.english, ja: w.japanese }))} open={open} onOpen={setOpen} />
        </>
      )}
      {word && <Word word={word} />}
    </div>
  );
}

// 文に出てくる言い方と単語。押すと、意味・発音・語源・つまずきやすい点を見せる
export default function LineWords({ text }) {
  const [open, setOpen] = useState(null);
  const items = findItems(text, byText, notes);
  if (items.length === 0) return null;
  const keyOf = (x) => x.phrase ?? x.word.id;
  const picked = items.find((x) => keyOf(x) === open);
  return (
    <div className="line-words">
      <p>この文の言い方と単語（押すと、くわしく出ます）</p>
      <Chips list={items.map((x) => ({ key: keyOf(x), text: x.phrase ?? x.word.english, ja: x.ja }))} open={open} onOpen={setOpen} />
      {picked && (picked.phrase ? <Phrase key={open} {...picked} /> : <Word key={open} {...picked} />)}
    </div>
  );
}
