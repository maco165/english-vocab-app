import { useState } from "react";
import grammar from "../data/grammar";
import { FRAME, pathOf } from "../data/paths";
import words from "../data/wordIndex";
import { WALLS } from "../data/find";
import { EXAMS, learningOrder } from "../utils/exams";
import { GOALS, goalFor, pathGoal, progress } from "../utils/grammarGoals";
import { choosePath, getFind, getGrammarDone, getSettings } from "../utils/settings";
import { cardStates, isMastered } from "../utils/srs";
import { getWordResults } from "../utils/storage";
import { PathChooser } from "./PathCard";
import Seed from "./Seed";
import { ArrowIcon, CheckIcon, ExternalLinkIcon } from "./icons";
import "./Path.css";

function Meter({ name, count, total, unit }) {
  return (
    <div className="path-meter">
      <span>{name}</span>
      <b>
        <strong>{count}</strong> / {total} {unit}
      </b>
      <i>
        <i style={{ width: `${(count / total) * 100}%` }} />
      </i>
    </div>
  );
}

// 学び方の枠組みの 5 つを、いまの進み具合と合わせて見せる
export default function Path({ onOpen }) {
  const [settings, setSettings] = useState(getSettings);
  const [changing, setChanging] = useState(false);
  const path = pathOf(settings.path);

  if (!path || changing) {
    return (
      <div className="path">
        <h1>なぜ、英語を学びたい？</h1>
        <p className="path-lead">理由で、最初に覚えるものが変わります。あとから変えられます。</p>
        <PathChooser
          value={settings.path}
          onChoose={(p) => {
            setSettings(choosePath(p));
            setChanging(false);
            window.scrollTo(0, 0);
          }}
        />
      </div>
    );
  }

  const states = cardStates(getWordResults());
  const pool = learningOrder(words, settings.exam);
  const mastered = pool.filter((w) => isMastered(states.get(w.id))).length;
  const started = pool.filter((w) => states.has(w.id)).length;
  const goal = pathGoal(path) ?? GOALS.find((g) => g.key === goalFor(settings.exam));
  const g = progress(grammar, getGrammarDone(), goal);
  const found = getFind();
  const walls = WALLS.filter((w) => found?.includes(w.key)).map((w) => w.name);

  const parts = {
    why: (
      <>
        <p className="path-reason">{path.label}</p>
        <p>{path.lead}</p>
        <button className="path-change" onClick={() => setChanging(true)}>
          理由を変える
        </button>
      </>
    ),
    where: (
      <>
        <p>{found === null ? "英文に合う絵を選ぶ 3 問。約 2 分で、迷う所の目安が分かります。" : walls.length > 0 ? `詰まっていそうな所: ${walls.join("、")}` : "前回の 3 問では、詰まっていませんでした。"}</p>
        <button className={found === null ? "btn-primary" : "btn-secondary"} onClick={() => onOpen("find")}>
          {found === null ? "3 問やってみる" : "もう一度"}
          <ArrowIcon size={16} />
        </button>
      </>
    ),
    what: (
      <>
        <p>単語の目標: {EXAMS[settings.exam]?.label ?? `全部の ${words.length} 語`}</p>
        <Meter name="学び始めた単語" count={started} total={pool.length} unit="語" />
        <Meter name="覚えた単語" count={mastered} total={pool.length} unit="語" />
        <Meter name={goal.ids ? "先にやる文法" : `文法（${goal.label}）`} count={g.count} total={g.total} unit="項目" />
        <div className="path-buttons">
          <button className="btn-primary" onClick={() => onOpen("quiz")}>
            今日の単語へ
          </button>
          <button className="btn-secondary" onClick={() => onOpen("grammar", g.next ? { grammar: g.next.id } : {})}>
            {g.next ? `文法「${g.next.title.replace(/\s*\([^()]*\)$/, "")}」` : "文法のページへ"}
          </button>
          {path.exam === null && (
            <button className="btn-secondary" onClick={() => onOpen("settings")}>
              試験と受験日を決める
            </button>
          )}
        </div>
      </>
    ),
    how: (
      <>
        <ol className="path-how">
          {path.steps.map((s) => (
            <li key={s.title}>
              <b>{s.title}</b>
              <p>{s.text}</p>
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.source} <ExternalLinkIcon size={12} />
              </a>
            </li>
          ))}
        </ol>
      </>
    ),
    real: (
      <>
        <Seed key={path.key} path={path} />
        <div className="path-buttons">
          <button className="btn-secondary" onClick={() => onOpen("read")}>
            読む練習
          </button>
          <button className="btn-secondary" onClick={() => onOpen("talk")}>
            会話の練習
          </button>
        </div>
      </>
    ),
  };
  const ok = { why: true, where: found !== null, what: g.next === null && started === pool.length };

  return (
    <div className="path">
      <h1>あなたの道すじ</h1>
      <ol className="path-frame">
        {FRAME.map((f, i) => (
          <li key={f.key}>
            <span className={`path-no ${ok[f.key] ? "is-ok" : ""}`} aria-hidden="true">
              {ok[f.key] ? <CheckIcon size={18} /> : i + 1}
            </span>
            <section>
              <h2>{f.name}</h2>
              {parts[f.key]}
            </section>
          </li>
        ))}
      </ol>
      <p className="path-lead">
        <a href="approach/">この枠組みと、4 つの理由の全部を読む</a>
      </p>
    </div>
  );
}
