import { useState, lazy, Suspense } from "react";
import LoadError from "./components/LoadError";
import PracticeSwitch from "./components/PracticeSwitch";
import { CodeIcon, ExternalLinkIcon, SettingsIcon } from "./components/icons";
import { MENU, PRACTICES, tabOf } from "./data/menu";
import { follow } from "./utils/follow";
import "./App.css";

// 単語データは大きいので、どの画面もヘッダーとメニューを描いたあとに読み込む
const Quiz = lazy(() => import("./components/Quiz"));
const Find = lazy(() => import("./components/Find"));
const FreePractice = lazy(() => import("./components/FreePractice"));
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

// ガイドのページなどから開くときの行き先。?page=words / ?page=map / ?word=demand / ?grammar=13
function readUrl() {
  const q = new URLSearchParams(window.location.search);
  if (q.has("word")) return { page: "words", word: q.get("word") };
  if (q.has("talk")) return { page: "talk", talk: Number(q.get("talk")) };
  if (q.has("grammar")) return { page: "grammar", grammar: Number(q.get("grammar")) };
  if (q.get("page") === "map") return { page: "words", view: "map" };
  const known = ["find", "path", "words", "grammar", "settings", ...PRACTICES.map(([key]) => key)];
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

  const tab = tabOf(page);
  return (
    <div className="app">
      <header className="app-header">
        <a className="brand" href="./" aria-label="Engle 英単語 ホームへ" onClick={follow(() => handleNav("quiz"))}>
          <span className="brand-mark" aria-hidden="true">E</span>
          <span className="brand-name">
            <span lang="ang">Engle</span> 英単語
          </span>
        </a>

        {/* 839px 以下では画面の下に固定するタブになる (App.css) */}
        <nav className="app-nav" aria-label="メニュー">
          {MENU.map(([key, label, href]) => (
            <a
              key={key}
              className="nav-btn"
              href={href || "./"}
              aria-current={tab === key ? "page" : undefined}
              onClick={key === "guide" ? undefined : follow(() => handleNav(key))}
            >
              {label}
            </a>
          ))}
        </nav>

        <button
          className="settings-link"
          aria-label="設定"
          aria-current={tab === "settings" ? "page" : undefined}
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
          <Suspense
            fallback={
              <>
                {tab === "talk" && !target.talk && <PracticeSwitch page={page} onOpen={handleNav} />}
                <p className="app-loading">読み込んでいます…</p>
              </>
            }
          >
            {page === "quiz" && <Quiz onFind={() => handleNav("find")} onPath={() => handleNav("path")} onReview={() => handleNav("review")} onOpen={handleNav} />}
            {page === "path" && <Path onOpen={handleNav} />}
            {page === "find" && (
              <Find onHome={() => handleNav("quiz")} onGrammar={(id) => handleNav("grammar", { grammar: id })} />
            )}
            {page === "sounds" && <Sounds onOpen={handleNav} />}
            {page === "read" && <Read onOpen={handleNav} />}
            {page === "talk" && <Talk initialId={target.talk} onOpen={handleNav} onGrammar={(id) => handleNav("grammar", { grammar: id })} />}
            {page === "review" && <Review key={reviewKey} onOpen={handleNav} />}
            {page === "free" && <FreePractice onOpen={handleNav} />}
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
