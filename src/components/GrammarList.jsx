import { useEffect, useState } from "react";
import grammar from "../data/grammar";
import { guidesForGrammar } from "../utils/guides";
import { grammarPrompt } from "../utils/askAi";
import { pathOf } from "../data/paths";
import { GOALS, goalFor, isDone, orderTask, pathGoal, progress } from "../utils/grammarGoals";
import { push, useKept } from "../utils/history";
import { addGrammarResult, getGrammarDone, getSettings, saveGrammarDone } from "../utils/settings";
import { FOCUS } from "../data/focus";
import { ROLES } from "../data/grammarRoles";
import AskAi from "./AskAi";
import Breakdown from "./Breakdown";
import GrammarCheck from "./GrammarCheck";
import GrammarGoals from "./GrammarGoals";
import GrammarMap from "./GrammarMap";
import GuideLinks from "./GuideLinks";
import Say from "./Say";
import { STAGE_LABEL } from "../utils/exams";
import { ChevronDownIcon, ChevronUpIcon, SearchIcon } from "./icons";
import "./GrammarList.css";

// "現在形 (Present Simple)" -> ["現在形", "(Present Simple)"]
function splitTitle(title) {
  const m = title.match(/^(.*?)\s*(\([^()]*\))$/);
  return m ? [m[1], m[2]] : [title, null];
}

export default function GrammarList({ initialId = null, onTalk }) {
  const [jump, setJump] = useState({ id: initialId }); // そこまで送る項目。同じ項目へもう一度送れるよう、毎回作り直す
  const [done, setDone] = useState(getGrammarDone);
  // 学ぶ理由を選んでいれば、その文法を最初のゴールにする
  const [goals] = useState(() => [pathGoal(pathOf(getSettings().path)), ...GOALS].filter(Boolean));
  const [{ search, role, focus, view, stage, openId, goalKey, trail }, keep] = useKept({
    search: "",
    role: "all", // 何をするための文法か (data/grammarRoles.js の番号)
    focus: null, // 実際の英文で多い文法だけを目立たせる ("talk" か "read")
    view: initialId ? "list" : "map",
    stage: "all",
    openId: initialId,
    goalKey: goals[0].key === "path" ? "path" : goalFor(getSettings().exam),
    trail: null, // 地図で開いている文法と、そこまで戻ってきた道
  });

  useEffect(() => {
    if (jump.id) document.getElementById(`grammar-${jump.id}`)?.scrollIntoView({ block: "start" });
  }, [jump]);

  // 絞り込みで隠れていても開けるように、条件を戻してから送る
  const open = (id) => {
    if (view === "map" || openId !== id) push({ page: "grammar", grammar: id });
    keep({ search: "", role: "all", stage: "all", view: "list", openId: id });
    setJump({ id });
  };
  const addDone = (id, no) => {
    const next = { ...done, [id]: [...new Set([...(done[id] ?? []), no])] };
    // 3 文そろった日を、1 回目の正解として復習の予定に入れる
    if (next[id].length === 3 && (done[id]?.length ?? 0) < 3) addGrammarResult(id, true);
    setDone(next);
    saveGrammarDone(next);
  };
  const { next } = progress(grammar, done, goals.find((g) => g.key === goalKey) ?? goals[0]);
  const [first] = useState(() => (next ? [next.id] : [])); // 地図を開いたときに見せる文法
  const [listTrail, setListTrail] = useState([]);
  const openNext = () => {
    if (next) open(next.id);
    else window.scrollTo(0, 0);
  };

  const filtered = grammar.filter((g) => {
    const matchRole = role === "all" || g.role === role;
    const matchSearch =
      search === "" ||
      g.title.toLowerCase().includes(search.toLowerCase()) ||
      g.explanation.includes(search) ||
      g.category.includes(search);
    return matchRole && matchSearch && (stage === "all" || g.stage === stage);
  });

  return (
    <div className="grammar">
      <div className="page-header grammar-header">
        <h1>文法</h1>
        <span className="page-count grammar-count">{view === "map" ? grammar.length : `${filtered.length} / ${grammar.length}`} 項目</span>
      </div>

      <GrammarGoals goals={goals} grammar={grammar} done={done} goalKey={goalKey} onGoal={(key) => keep({ goalKey: key })} onOpen={open} />

      <div className="grammar-view" role="group" aria-label="見せ方">
        {[["map", "学ぶ順番の地図"], ["list", "一覧"]].map(([key, label]) => (
          <button key={key} aria-pressed={view === key} onClick={() => keep({ view: key })}>
            {label}
          </button>
        ))}
      </div>

      <div className="grammar-roles" role="group" aria-label="何をするための文法か">
        {Object.entries(ROLES).map(([key, r]) => {
          const items = grammar.filter((g) => g.role === Number(key));
          const on = role === Number(key);
          return (
            <button key={key} aria-pressed={on} onClick={() => keep({ role: on ? "all" : Number(key) })}>
              <b>{r.label}</b>
              <small>
                {items.filter((g) => isDone(g, done)).length} / {items.length}
              </small>
            </button>
          );
        })}
      </div>

      {view === "map" && (
        <>
          <p className="grammar-map-lead">
            上から下へ進みます。線は、先に分かっていると楽な文法です。押すと、例文を部品に分けて見せます。
          </p>
          <div className="grammar-focus" role="group" aria-label="実際の英文で多い文法">
            <span>重点</span>
            {Object.entries(FOCUS).map(([key, f]) => (
              <button key={key} className={`category-btn ${focus === key ? "active" : ""}`} aria-pressed={focus === key} onClick={() => keep({ focus: focus === key ? null : key })}>
                {f.label}
              </button>
            ))}
            <a href="overlap/#focus">数えた結果を見る</a>
          </div>
          <GrammarMap focus={focus} done={done} nextId={next?.id} role={role} trail={trail ?? first} onTrail={(next) => keep({ trail: next })} onPractice={open} onTalk={onTalk} />
          <p className="grammar-map-note">
            段階は学習指導要領に、線は「この形を使うのに要るか」で当サイトが引いたものです。覚えやすい順は母語でも変わることが分かっていて、日本語を話す人は複数の
            s と冠詞が身につくのが遅めでした（
            <a href="https://doi.org/10.1111/j.1467-9922.2009.00524.x" target="_blank" rel="noopener noreferrer">
              Luk と Shirai (2009)
            </a>
            。要旨で確認）。順番どおりでなくても、気になる所から始めて大丈夫です。{" "}
            <a href="grammar-map/">全部の分解を 1 ページで読む</a>
          </p>
        </>
      )}

      {view === "list" && (
        <>
      <div className="search-box">
        <SearchIcon size={20} />
        <input
          className="grammar-search"
          type="text"
          placeholder="文法を検索..."
          value={search}
          onChange={(e) => keep({ search: e.target.value })}
        />
      </div>

      <div className="filter-row" role="group" aria-label="学習指導要領の学校段階で絞る">
        {[["all", "全段階"], ...Object.entries(STAGE_LABEL)].map(([key, label]) => (
          <button
            key={key}
            className={`category-btn ${stage === key ? "active" : ""}`}
            aria-pressed={stage === key}
            onClick={() => keep({ stage: key })}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grammar-items">
        {filtered.map((g) => {
          const isOpen = openId === g.id;
          const [titleJa, titleEn] = splitTitle(g.title);
          return (
            <div key={g.id} id={`grammar-${g.id}`} className={`grammar-item ${isOpen ? "open" : ""}`}>
              <button
                className="grammar-item-header"
                onClick={() => {
                  keep({ openId: isOpen ? null : g.id });
                  setListTrail([]);
                }}
              >
                <div className="grammar-item-title">
                  <span className="grammar-category-tag">{ROLES[g.role].short}</span>
                  {g.stage !== "none" && (
                    <span className="grammar-stage-tag">{STAGE_LABEL[g.stage]}</span>
                  )}
                  <strong>
                    {titleJa}
                    {titleEn && (
                      <>
                        {" "}
                        <span className="grammar-title-en">{titleEn}</span>
                      </>
                    )}
                  </strong>
                </div>
                <span className="grammar-dots" role="img" aria-label={`例文 ${g.examples.length} 文のうち ${done[g.id]?.length ?? 0} 文できた`}>
                  {g.examples.map((_, i) => (
                    <i key={i} className={done[g.id]?.includes(i) ? "on" : undefined} />
                  ))}
                </span>
                <span className="grammar-toggle">
                  {isOpen ? <ChevronUpIcon size={20} /> : <ChevronDownIcon size={20} />}
                </span>
              </button>

              {isOpen && (
                <div className="grammar-item-body">
                  <p className="grammar-explanation">{g.explanation}</p>

                  <div className="grammar-structure">
                    <span className="grammar-structure-label">構文</span>
                    <code>{g.structure}</code>
                  </div>

                  <GrammarCheck item={g} doneNos={done[g.id] ?? []} onRight={(no) => addDone(g.id, no)} onFinish={openNext}>
                    <div className="grammar-examples">
                      <span className="grammar-examples-label">例文</span>
                      {g.examples.map((ex, i) => (
                        <div key={i} className="grammar-example">
                          <p className="grammar-example-en">
                          {ex.en} <Say text={orderTask(ex).answers[0]} />
                        </p>
                          <p className="grammar-example-ja">{ex.ja}</p>
                        </div>
                      ))}
                    </div>
                    <details className="grammar-breakdown">
                      <summary>例文を分解して見る</summary>
                      <Breakdown trail={listTrail[0] === g.id ? listTrail : [g.id]} onTrail={setListTrail} />
                    </details>
                    <AskAi text={grammarPrompt(g)} />
                  </GrammarCheck>
                  <button className="btn-secondary grammar-talk" onClick={() => onTalk(g.id)}>
                    この文法を使う会話へ
                  </button>
                  <GuideLinks chapters={guidesForGrammar(g.id)} />
                </div>
              )}
            </div>
          );
        })}
      </div>
        </>
      )}
    </div>
  );
}
