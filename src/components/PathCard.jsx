import { useState } from "react";
import { GROUPS, PATHS, pathOf } from "../data/paths";
import { choosePath, getSettings } from "../utils/settings";
import Seed from "./Seed";
import "./PathCard.css";

export function PathChooser({ onChoose }) {
  return (
    <div className="path-groups">
      {GROUPS.map((g) => (
        <div key={g.aim} role="group" aria-label={g.label}>
          <h3>{g.label}</h3>
          {PATHS.filter((p) => p.aim === g.aim).map((p) => (
            <button key={p.key} onClick={() => onChoose(p)}>
              <b>{p.label}</b>
              <small>{p.who}</small>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

// ホームのカード。理由を選ぶ前は選択肢を、選んだあとは今日のタネを見せる。選び直すのは設定で
export default function PathCard({ onOpen }) {
  const [path] = useState(() => pathOf(getSettings().path));
  if (!path) {
    return (
      <section className="path-card">
        <h2>なぜ、英語を学びたい？</h2>
        <p>理由で、最初に覚えるものが変わります。近いものを 1 つ選んでください。</p>
        <PathChooser
          onChoose={(p) => {
            choosePath(p);
            onOpen("progress");
          }}
        />
      </section>
    );
  }
  return (
    <section className="path-card">
      <div className="path-card-head">
        <h2>{path.label}</h2>
        <button className="path-change" onClick={() => onOpen("settings")}>
          理由を変える
        </button>
      </div>
      <Seed path={path} />
    </section>
  );
}
