import { lazy, Suspense, useState } from "react";
import { WALLS } from "../data/find";
import grammar from "../data/grammar";
import { FRAME, pathOf } from "../data/paths";
import words from "../data/wordIndex";
import { EXAMS, learningOrder } from "../utils/exams";
import { GOALS, goalFor, isDone, pathGoal, progress } from "../utils/grammarGoals";
import { useKept } from "../utils/history";
import { getPractice, practiceCounts } from "../utils/practice";
import { choosePath, getFind, getGrammarDone, getSettings } from "../utils/settings";
import { cardStates, dayOf, dueIds, isMastered } from "../utils/srs";
import { getStats, getWordResults } from "../utils/storage";
import LoadError from "./LoadError";
import { PathChooser } from "./PathCard";
import Score from "./Score";
import WordGraphs from "./WordGraphs";
import { ArrowIcon, CheckIcon, ChevronDownIcon, ChevronUpIcon, ExternalLinkIcon } from "./icons";
import "./Progress.css";

// 和訳の入った大きいデータが要るので、進み具合を描いたあとに読み込む
const Mistakes = lazy(() => import("./Mistakes"));

// 学び方の枠組みの 5 つと、単語・文法・会話・読む・聞き分けの進み
export default function Progress({ onOpen }) {
  const [settings, setSettings] = useState(getSettings);
  const [{ states, stats, today, done, found, tried }] = useState(() => ({
    states: cardStates(getWordResults()),
    stats: getStats(),
    today: dayOf(Date.now()),
    done: getGrammarDone(),
    found: getFind(),
    tried: getPractice().tried,
  }));

  const path = pathOf(settings.path);
  const pool = learningOrder(words, settings.exam);
  const started = pool.filter((w) => states.has(w.id)).length;
  const goal = pathGoal(path) ?? GOALS.find((g) => g.key === goalFor(settings.exam));
  const g = progress(grammar, done, goal);
  const walls = WALLS.filter((w) => found?.includes(w.key)).map((w) => w.name);
  const reviews = dueIds(states, today).length;
  const mistakes = Object.entries(stats.wordStats).filter(([, s]) => s.incorrect > 0);

  // まだ 1 語も始めていない人には、次にやる段を開いておく。toggled は、押して開け閉めした段
  const next = states.size > 0 ? null : path === null ? "why" : found === null ? "where" : "what";
  const [{ toggled, shown }, keep] = useKept({ toggled: {}, shown: 10 });

  // 段ごとの [いまの状態 (1 行), 開いたときの中身]。理由で決まる段は、理由を選ぶまで出さない
  const parts = {
    why: [
      path ? path.label : "まだ選んでいません",
      <>
        <p>{path ? path.lead : "理由で、最初に覚えるものが変わります。あとから変えられます。"}</p>
        {path ? (
          <button className="btn-secondary" onClick={() => onOpen("settings")}>
            設定で理由を変える
            <ArrowIcon size={16} />
          </button>
        ) : (
          <PathChooser
            onChoose={(p) => {
              setSettings(choosePath(p));
              window.scrollTo(0, 0);
            }}
          />
        )}
        <a href="approach/">この 5 つの段と、4 つの理由の全部を読む</a>
      </>,
    ],
    where: [
      found === null ? "3 問で見つける" : walls.length > 0 ? walls.join("、") : "詰まっていません",
      <>
        <p>{found === null ? "英文に合う絵を選ぶ 3 問。約 2 分で、迷う所の目安が分かります。" : walls.length > 0 ? `詰まっていそうな所: ${walls.join("、")}` : "前回の 3 問では、詰まっていませんでした。"}</p>
        <button className={found === null ? "btn-primary" : "btn-secondary"} onClick={() => onOpen("find")}>
          {found === null ? "3 問やってみる" : "もう一度"}
          <ArrowIcon size={16} />
        </button>
      </>,
    ],
    what: [
      EXAMS[settings.exam]?.label ?? "全部の語",
      <>
        <p>
          単語の目標: {EXAMS[settings.exam]?.label ?? "全部の語"}（{pool.length.toLocaleString()} 語）
          <br />
          {goal.ids ? "先にやる文法" : `文法（${goal.label}）`}: {g.count} / {g.total} 項目
        </p>
        <div className="path-buttons">
          <button className="btn-primary" onClick={() => onOpen("quiz")}>
            今日の単語へ
          </button>
          <button className="btn-secondary" onClick={() => onOpen("grammar", g.next ? { grammar: g.next.id } : {})}>
            {g.next ? `文法「${g.next.title.replace(/\s*\([^()]*\)$/, "")}」` : "文法のページへ"}
          </button>
          {path?.exam === null && (
            <button className="btn-secondary" onClick={() => onOpen("settings")}>
              試験と受験日を決める
            </button>
          )}
        </div>
      </>,
    ],
    how: path && [
      `${path.steps.length} つのコツ`,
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
      </ol>,
    ],
    real: path && [
      `試したタネ ${path.seeds.filter((s) => tried.includes(s.en)).length} / ${path.seeds.length}`,
      <>
        <p>毎日 1 つの「タネ」を、実際の英語で試します。今日のタネは、ホームにあります。</p>
        <button className="btn-secondary" onClick={() => onOpen("quiz")}>
          今日のタネへ
          <ArrowIcon size={16} />
        </button>
      </>,
    ],
  };
  const ok = { why: path !== null, where: found !== null, what: g.next === null && started === pool.length };

  // [押すと移る画面, 名前, 数えたもの, [数, 全部の数], 添える文]
  const counts = practiceCounts();
  const mastered = pool.filter((w) => isMastered(states.get(w.id))).length;
  const meters = [
    ["words", "単語", "学び始めた", [started, pool.length], `覚えた ${mastered.toLocaleString()}`],
    ["grammar", "文法", "できた", [grammar.filter((item) => isDone(item, done)).length, grammar.length]],
    ["talk", "会話", "練習した", counts.talk],
    ["read", "読む", "読んだ", counts.read],
    ["sounds", "聞き分け", "練習した", counts.sounds],
  ];

  return (
    <div className="progress">
      <h1>進み具合</h1>
      <ol className="rows" aria-label="あなたの道すじ">
        {FRAME.map((f, i) => {
          if (!parts[f.key]) return null;
          const [now, body] = parts[f.key];
          const isOpen = toggled[f.key] ?? f.key === next;
          return (
            <li key={f.key}>
              <button className="row path-row" aria-expanded={isOpen} onClick={() => keep({ toggled: { ...toggled, [f.key]: !isOpen } })}>
                <span className={`path-no ${ok[f.key] ? "is-ok" : ""}`} aria-hidden="true">
                  {ok[f.key] ? <CheckIcon size={14} /> : i + 1}
                </span>
                <b>{f.name}</b>
                <span className="path-now">{now}</span>
                {isOpen ? <ChevronUpIcon size={18} /> : <ChevronDownIcon size={18} />}
              </button>
              {isOpen && <div className="row-body">{body}</div>}
            </li>
          );
        })}
      </ol>

      <section aria-labelledby="progress-now">
        <h2 id="progress-now">いまの進み</h2>
        <ul className="rows">
          {meters.map(([page, name, what, [count, total], more]) => (
            <li key={page}>
              <button className="row meter-row" onClick={() => onOpen(page)}>
                <b>{name}</b>
                <span>
                  {what} <strong>{count.toLocaleString()}</strong> / {total.toLocaleString()}
                  {more && <small> · {more}</small>}
                </span>
                <i>
                  <i style={{ width: `${(count / total) * 100}%` }} />
                </i>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <WordGraphs states={states} today={today} />

      {stats.total > 0 && (
        <section className="summary-card">
          <h2>答えた {stats.total.toLocaleString()} 問</h2>
          <Score correct={stats.correct} total={stats.total} />
        </section>
      )}

      {mistakes.length > 0 && (
        <section aria-labelledby="progress-mistakes">
          <div className="mistakes-header">
            <h2 id="progress-mistakes">
              間違えた単語
              <span className="badge badge-ng badge-num">{mistakes.length}</span>
            </h2>
            {reviews > 0 && (
              <button className="btn-warn" onClick={() => onOpen("review")}>
                復習の {reviews} 語へ
                <ArrowIcon size={16} />
              </button>
            )}
          </div>
          <LoadError>
            <Suspense fallback={<p className="app-loading">読み込んでいます…</p>}>
              <Mistakes list={mistakes} shown={shown} onMore={() => keep({ shown: shown + 50 })} onOpen={onOpen} />
            </Suspense>
          </LoadError>
        </section>
      )}
    </div>
  );
}
