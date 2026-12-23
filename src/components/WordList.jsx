import { useState } from "react";
import words from "../data/words";
import { EXAMS } from "../utils/exams";
import { SearchIcon } from "./icons";
import { wordPrompt } from "../utils/askAi";
import AskAi from "./AskAi";
import Say from "./Say";
import GuideLinks from "./GuideLinks";
import { guidesForWord } from "../utils/guides";
import { Groups, Senses } from "./Meaning";
import MeaningMap from "./MeaningMap";
import { Etymology, Ipa, WordLinks, WordTags, TechNote, Tip } from "./WordFacts";
import "./WordList.css";

const sorted = [...words].sort((a, b) => a.english.localeCompare(b.english, "en"));
const PAGE = 50; // 一度に描く数。全部描くとスマホで開くのが遅くなる

export default function WordList({ initialSearch = "", initialView = "list" }) {
  const [view, setView] = useState(initialView); // "list" (A–Z 順) | "map" (意味の仲間)
  const [place, setPlace] = useState({ field: null }); // 意味の地図で見ていた所。語を押して一覧へ移っても、戻れば同じ所から続けられる
  const [search, setSearch] = useState(initialSearch);
  const [exam, setExam] = useState("all");
  const [limit, setLimit] = useState(PAGE);

  const text = search.trim().toLowerCase();
  const filtered = sorted.filter(
    (w) =>
      (exam === "all" || EXAMS[exam].match(w)) &&
      (w.english.toLowerCase().includes(text) || w.senses.some((s) => s.ja.includes(text)))
  );
  // 打った語そのものを先頭に出す
  if (text) filtered.sort((a, b) => (b.english.toLowerCase() === text) - (a.english.toLowerCase() === text));

  const show = (nextSearch, nextExam) => {
    setSearch(nextSearch);
    setExam(nextExam);
    setLimit(PAGE);
  };

  const goTo = (word) => {
    show(word.english, "all");
    setView("list");
    window.scrollTo(0, 0);
  };

  return (
    <div className="wordlist">
      <div className="page-header wordlist-header">
        <h1>単語一覧</h1>
        <span className="page-count wordlist-count">{view === "map" ? words.length : `${filtered.length} / ${words.length}`} 語</span>
      </div>

      <div className="filter-row" role="group" aria-label="並べ方">
        {[["list", "A–Z 順"], ["map", "意味の地図"]].map(([key, label]) => (
          <button key={key} className={`category-btn ${view === key ? "active" : ""}`} aria-pressed={view === key} onClick={() => setView(key)}>
            {label}
          </button>
        ))}
      </div>
      {view === "map" ? <MeaningMap place={place} onMove={setPlace} onPick={goTo} /> : (
      <>
      <div className="search-box">
        <SearchIcon size={20} />
        <input
          className="wordlist-search"
          type="text"
          aria-label="単語を検索"
          placeholder="単語を検索..."
          value={search}
          onChange={(e) => show(e.target.value, exam)}
        />
      </div>

      <div className="filter-row" role="group" aria-label="試験や目的の目安で絞る">
        {[["all", "すべて"], ...Object.entries(EXAMS).map(([key, e]) => [key, e.label])].map(([key, label]) => (
          <button
            key={key}
            className={`category-btn ${exam === key ? "active" : ""}`}
            aria-pressed={exam === key}
            onClick={() => show(search, key)}
          >
            {label}
          </button>
        ))}
      </div>
      {exam === "tech" && (
        <p className="wordlist-note">Kubernetes・MDN・Git の文書と、公開のログ集によく出る語です。技術での意味が違う語には、その意味を添えています。</p>
      )}
      {!["all", "tech"].includes(exam) && (
        <p className="wordlist-note">
          試験の実施団体が公表した一覧ではなく、公開の語彙リストから推した目安です。
        </p>
      )}

      <ol className="wordlist-items">
        {filtered.slice(0, limit).map((w) => (
          <li key={w.id} className="word-card wordlist-item">
            <div className="word-head">
              <span className="word-en wordlist-english">{w.english}</span>
              <Ipa word={w} />
              <Say text={w.english} />
              <span className="word-ja wordlist-japanese">{w.japanese}</span>
            </div>
            <WordTags word={w} />
            <Senses word={w} />
            <TechNote word={w} />
            <Tip word={w} />
            <Groups word={w} onPick={goTo} />
            <WordLinks word={w} onPick={goTo} />
            <Etymology word={w} onPick={goTo} />
            <GuideLinks chapters={guidesForWord(w.id)} />
            <AskAi text={wordPrompt(w)} />
          </li>
        ))}
      </ol>
      {filtered.length > limit && (
        <button className="btn-secondary wordlist-more" onClick={() => setLimit(limit + PAGE)}>
          続きを見る（残り {filtered.length - limit} 語）
        </button>
      )}
      </>
      )}
    </div>
  );
}
