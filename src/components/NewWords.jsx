import { useState } from "react";
import { knownIds } from "../utils/storage";
import { Etymology, Ipa, WordLinks, WordTags, TechNote, Tip } from "./WordFacts";
import Say from "./Say";
import { ArrowIcon } from "./icons";
import "./Today.css";

function Card({ word: w, known }) {
  return (
    <li className="word-card new-word">
      <div className="word-head">
        <span className="word-en">{w.english}</span>
        <Ipa word={w} />
        <Say text={w.english} />
        <span className="word-ja">{w.japanese}</span>
      </div>
      <WordTags word={w} />
      <TechNote word={w} />
      <Tip word={w} />
      <div>
        <p className="word-example">
          {w.example} <Say text={w.example} label="例文" />
        </p>
        <p className="word-example-ja">{w.exampleJa}</p>
      </div>
      <WordLinks word={w} known={known} />
      <Etymology word={w} known={known} />
    </li>
  );
}

// 新しい単語を、クイズの前に見て覚える画面。見たあと、英語を隠して言ってみることもできる
export default function NewWords({ words: list, onNext }) {
  const [known] = useState(knownIds);
  const [hiding, setHiding] = useState(false);
  const [opened, setOpened] = useState(() => new Set());
  return (
    <div className="new-words">
      <div className="page-header">
        <h1>{hiding ? "英語で言ってみる" : "新しい単語"}</h1>
        <span className="page-count">{hiding ? `${opened.size} / ${list.length} 語` : `${list.length} 語`}</span>
      </div>
      <p className="new-words-lead">
        {hiding ? "日本語を見て、英語を声に出してから開きます。" : "見て、隠して、言ってみる。そのあと、クイズで確かめます。"}
        <a href="connect/">何とつなげると覚えやすい？</a>
      </p>
      <ol className="new-words-items">
        {list.map((w) =>
          hiding && !opened.has(w.id) ? (
            <li key={w.id} className="word-card new-word-hidden">
              <span className="word-ja">{w.japanese}</span>
              <button className="btn-secondary" onClick={() => setOpened(new Set(opened).add(w.id))}>
                言ってみた
              </button>
            </li>
          ) : (
            <Card key={w.id} word={w} known={known} />
          )
        )}
      </ol>
      <div className="new-words-actions">
        {!hiding && (
          <button
            className="btn-secondary"
            onClick={() => {
              setHiding(true);
              window.scrollTo(0, 0);
            }}
          >
            隠して、言ってみる
          </button>
        )}
        <button className="btn-primary new-words-next" onClick={onNext}>
          クイズへ
          <ArrowIcon size={18} />
        </button>
      </div>
    </div>
  );
}
