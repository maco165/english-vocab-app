import { useState, lazy, Suspense } from "react";
import LoadError from "./components/LoadError";
import { CodeIcon, ExternalLinkIcon, SettingsIcon } from "./components/icons";
import "./App.css";

// 単語データは大きいので、どの画面もヘッダーとメニューを描いたあとに読み込む
const Quiz = lazy(() => import("./components/Quiz"));
const Find = lazy(() => import("./components/Find"));
const Path = lazy(() => import("./components/Path"));
const Read = lazy(() => import("./components/Read"));
const Review = lazy(() => import("./components/Review"));
const Sounds = lazy(() => import("./components/Sounds"));
const Stats = lazy(() => import("./components/Stats"));
const Talk = lazy(() => import("./components/Talk"));
const WordList = lazy(() => import("./components/WordList"));
const GrammarList = lazy(() => import("./components/GrammarList"));
const QA = lazy(() => import("./components/QA"));
const Settings = lazy(() => import("./components/Settings"));

const pages = [
  { key: "quiz", label: "クイズ" },
  { key: "review", label: "復習" },
  { key: "words", label: "単語" },
  { key: "grammar", label: "文法" },
];

// ガイドのページなどから開くときの行き先。?page=words / ?page=map / ?word=demand / ?grammar=13
function readUrl() {
  const q = new URLSearchParams(window.location.search);
  if (q.has("word")) return { page: "words", word: q.get("word") };
  if (q.has("talk")) return { page: "talk", talk: Number(q.get("talk")) };
  if (q.has("grammar")) return { page: "grammar", grammar: Number(q.get("grammar")) };
  if (q.get("page") === "map") return { page: "words", view: "map" };
  const known = ["find", "path", "sounds", "read", "talk", "settings", ...pages.map((p) => p.key)];
  return { page: known.includes(q.get("page")) ? q.get("page") : "quiz" };
}

export default function App() {
  const [target, setTarget] = useState(readUrl);
  const [page, setPage] = useState(target.page);
  // 復習を開くたびに作り直し、最新の記録から出題する
  const [reviewKey, setReviewKey] = useState(0);

  const handleNav = (key, to = {}) => {
    if (key === "review") setReviewKey((k) => k + 1);
    // 行き先の指定は最初の 1 回だけ使う。残すと、再読み込みのたびに同じ所へ飛ぶ
    setTarget(to);
    window.history.replaceState(null, "", window.location.pathname);
    setPage(key);
    window.scrollTo(0, 0);
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">E</span>
          <span className="brand-name">
            <span lang="ang">Engle</span> 英単語
          </span>
        </div>

        {/* 839px 以下では画面の下に固定するタブになる (App.css) */}
        <nav className="app-nav" aria-label="メニュー">
          {pages.map((p) => (
            <button
              key={p.key}
              className={`nav-btn ${page === p.key ? "active" : ""}`}
              aria-current={page === p.key ? "page" : undefined}
              onClick={() => handleNav(p.key)}
            >
              {p.label}
            </button>
          ))}
          <a className="nav-btn" href="guide/">
            ガイド
          </a>
        </nav>

        <button
          className={`settings-link ${page === "settings" ? "active" : ""}`}
          aria-label="設定"
          aria-current={page === "settings" ? "page" : undefined}
          onClick={() => handleNav("settings")}
        >
          <SettingsIcon size={22} />
        </button>

        <a
          className="repo-link"
          href="https://github.com/maco165/english-vocab-app"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHubリポジトリを開く（新しいタブ）"
        >
          <CodeIcon size={18} />
          <span className="repo-link__label">GitHub</span>
          <ExternalLinkIcon size={14} className="repo-link__ext" />
        </a>
      </header>

      <main className="app-main">
        <LoadError key={page}>
          <Suspense fallback={<p className="app-loading">読み込んでいます…</p>}>
            {page === "quiz" && <Quiz onFind={() => handleNav("find")} onPath={() => handleNav("path")} onReview={() => handleNav("review")} onOpen={handleNav} />}
            {page === "path" && <Path onOpen={handleNav} />}
            {page === "find" && (
              <Find onHome={() => handleNav("quiz")} onGrammar={(id) => handleNav("grammar", { grammar: id })} />
            )}
            {page === "sounds" && <Sounds />}
            {page === "read" && <Read />}
            {page === "talk" && <Talk initialId={target.talk} onGrammar={(id) => handleNav("grammar", { grammar: id })} />}
            {page === "review" && <Review key={reviewKey} />}
            {page === "words" && <WordList initialSearch={target.word} initialView={target.view} />}
            {page === "grammar" && <GrammarList initialId={target.grammar} onTalk={(id) => handleNav("talk", { talk: id })} />}
            {page === "stats" && <Stats onReview={() => handleNav("review")} />}
            {page === "settings" && <Settings onOpen={handleNav} />}
            {page === "qa" && <QA />}
          </Suspense>
        </LoadError>
      </main>
    </div>
  );
}
