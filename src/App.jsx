import { useEffect, useState, lazy, Suspense } from "react";
import LoadError from "./components/LoadError";
import PracticeSwitch from "./components/PracticeSwitch";
import { CodeIcon, ExternalLinkIcon, SettingsIcon } from "./components/icons";
import { MENU, REPO, tabOf } from "./data/menu";
import { follow } from "./utils/follow";
import { leaveRun, move } from "./utils/history";
import { readUrl, titleOf } from "./utils/route";
import "./App.css";

// 単語データは大きいので、どの画面もヘッダーとメニューを描いたあとに読み込む
const Quiz = lazy(() => import("./components/Quiz"));
const Find = lazy(() => import("./components/Find"));
const FreePractice = lazy(() => import("./components/FreePractice"));
const Progress = lazy(() => import("./components/Progress"));
const Read = lazy(() => import("./components/Read"));
const Review = lazy(() => import("./components/Review"));
const Sounds = lazy(() => import("./components/Sounds"));
const Talk = lazy(() => import("./components/Talk"));
const WordList = lazy(() => import("./components/WordList"));
const GrammarList = lazy(() => import("./components/GrammarList"));
const QA = lazy(() => import("./components/QA"));
const Settings = lazy(() => import("./components/Settings"));

const HOME_TITLE = document.title;

export default function App() {
  // n は画面を移るたびに増える。key に使い、同じ画面を開き直したときも最初から作る
  const [at, setAt] = useState(() => ({ ...readUrl(window.location.search), n: 0 }));
  const { page } = at;

  const nav = (key, to = {}) => {
    move({ page: key, ...to });
    setAt({ page: key, ...to, n: at.n + 1 });
    window.scrollTo(0, 0);
  };

  // ブラウザの「戻る」と「進む」。進んだ先が終わった出題なら、始めた画面まで戻る
  useEffect(() => {
    const show = () => {
      if (window.history.state?.running) leaveRun();
      else setAt((last) => ({ ...readUrl(window.location.search), n: last.n + 1 }));
    };
    window.addEventListener("popstate", show);
    return () => window.removeEventListener("popstate", show);
  }, []);

  // ブラウザーのタブと、「戻る」の一覧に出る題
  useEffect(() => {
    document.title = titleOf(page) ? `${titleOf(page)} | Engle 英単語` : HOME_TITLE;
  }, [page]);

  const tab = tabOf(page);
  return (
    <div className="app">
      <header className="app-header">
        <a className="brand" href="./" aria-label="Engle 英単語 ホームへ" onClick={follow(() => nav("quiz"))}>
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
              onClick={key === "guide" ? undefined : follow(() => nav(key))}
            >
              {label}
            </a>
          ))}
        </nav>

        <button
          className="settings-link"
          aria-label="設定"
          aria-current={tab === "settings" ? "page" : undefined}
          onClick={() => nav("settings")}
        >
          <SettingsIcon size={22} />
        </button>

        <a
          className="repo-link"
          href={REPO}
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
        <LoadError key={at.n}>
          <Suspense
            fallback={
              <>
                {tab === "talk" && !at.talk && !at.read && <PracticeSwitch page={page} onOpen={nav} />}
                <p className="app-loading">読み込んでいます…</p>
              </>
            }
          >
            {page === "quiz" && <Quiz onFind={() => nav("find")} onReview={() => nav("review")} onOpen={nav} />}
            {page === "progress" && <Progress onOpen={nav} />}
            {page === "find" && (
              <Find onHome={() => nav("quiz")} onGrammar={(id) => nav("grammar", { grammar: id })} />
            )}
            {page === "sounds" && <Sounds onOpen={nav} />}
            {page === "read" && <Read id={at.read} onOpen={nav} />}
            {page === "talk" && <Talk id={at.talk} onOpen={nav} />}
            {page === "review" && <Review onOpen={nav} />}
            {page === "free" && <FreePractice onOpen={nav} />}
            {page === "words" && <WordList initialSearch={at.word} initialView={at.view} />}
            {page === "grammar" && <GrammarList initialId={at.grammar} onTalk={(id) => nav("talk", { talk: id })} />}
            {page === "settings" && <Settings onOpen={nav} />}
            {page === "qa" && <QA />}
          </Suspense>
        </LoadError>
      </main>
    </div>
  );
}
