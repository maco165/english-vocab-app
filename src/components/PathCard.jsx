import { useState } from "react";
import { GROUPS, PATHS, pathOf } from "../data/paths";
import { choosePath, getSettings } from "../utils/settings";
import Seed from "./Seed";
import { ArrowIcon } from "./icons";
import "./Path.css";

export function PathChooser({ value, onChoose }) {
  return (
    <div className="path-groups">
      {GROUPS.map((g) => (
        <div key={g.aim} role="group" aria-label={g.label}>
          <h3>{g.label}</h3>
          {PATHS.filter((p) => p.aim === g.aim).map((p) => (
            <button key={p.key} aria-pressed={value === p.key} onClick={() => onChoose(p)}>
              <b>{p.label}</b>
              <small>{p.who}</small>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

// ホームのカード。理由を選ぶ前は選択肢を、選んだあとは今日のタネを見せる
export default function PathCard({ onOpen }) {
  const [path, setPath] = useState(() => pathOf(getSettings().path));
  if (!path) {
    return (
      <section className="path-card">
        <h2>なぜ、英語を学びたい？</h2>
        <p>理由で、最初に覚えるものが変わります。近いものを 1 つ選んでください。</p>
        <PathChooser
          onChoose={(p) => {
            choosePath(p);
            onOpen();
          }}
        />
      </section>
    );
  }
  return (
    <section className="path-card">
      <div className="path-card-head">
        <h2>{path.label}</h2>
        <button className="path-change" onClick={() => setPath(null)}>
          理由を変える
        </button>
      </div>
      <Seed key={path.key} path={path} />
      <button className="btn-secondary path-open" onClick={onOpen}>
        あなたの道すじを見る
        <ArrowIcon size={16} />
      </button>
    </section>
  );
}
