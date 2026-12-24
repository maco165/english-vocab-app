import words from "../data/words";
import { EXAMS } from "../utils/exams";
import { push, useKept } from "../utils/history";
import { isOpenRow } from "../utils/openRow";
import { ChevronDownIcon, ChevronUpIcon, SearchIcon } from "./icons";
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
const PAGE = 100; // 一度に描く数。全部描くとスマホで開くのが遅くなる

export default function WordList({ initialSearch = "", initialView = "list" }) {
  // view は "list" (A–Z 順) か "map" (意味の仲間)、place は意味の地図で見ていた所、toggled は押して開け閉めした語
  const [{ view, place, search, exam, limit, toggled }, keep] = useKept({ view: initialView, place: { field: null }, search: initialSearch, exam: "all", limit: PAGE, toggled: {} });

  const text = search.trim().toLowerCase();
  const filtered = sorted.filter(
    (w) =>
      (exam === "all" || EXAMS[exam].match(w)) &&
      (w.english.toLowerCase().includes(text) || w.senses.some((s) => s.ja.includes(text)))
  );
  // 打った語そのものを先頭に出す
  if (text) filtered.sort((a, b) => (b.english.toLowerCase() === text) - (a.english.toLowerCase() === text));

  const show = (nextSearch, nextExam) => keep({ search: nextSearch, exam: nextExam, limit: PAGE, toggled: {} });

  const goTo = (word) => {
    push({ page: "words", word: word.english });
    keep({ view: "list" });
    show(word.english, "all");
    window.scrollTo(0, 0);
  };
  const moveOnMap = (next) => {
    if (next.field !== place.field) push({ page: "words", view: "map" });
    keep({ place: next });
  };

  return (
    <div className="wordlist">
      <div className="page-header wordlist-header">
        <h1>単語一覧</h1>
        <span className="page-count wordlist-count">{view === "map" ? words.length : `${filtered.length} / ${words.length}`} 語</span>
      </div>

      <div className="filter-row" role="group" aria-label="並べ方">
        {[["list", "A–Z 順"], ["map", "意味の地図"]].map(([key, label]) => (
          <button key={key} className={`category-btn ${view === key ? "active" : ""}`} aria-pressed={view === key} onClick={() => keep({ view: key })}>
            {label}
          </button>
        ))}
      </div>
      {view === "map" ? <MeaningMap place={place} onMove={moveOnMap} onPick={goTo} /> : (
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
        {filtered.slice(0, limit).map((w) => {
          const isOpen = isOpenRow(w, { toggled, text, found: filtered.length });
          return (
            <li key={w.id} className={`wordlist-item ${isOpen ? "open" : ""}`}>
              <button className="wordlist-row" aria-expanded={isOpen} onClick={() => keep({ toggled: { ...toggled, [w.id]: !isOpen } })}>
                <b lang="en">{w.english}</b>
                <span>{w.japanese}</span>
                {isOpen ? <ChevronUpIcon size={18} /> : <ChevronDownIcon size={18} />}
              </button>
              {isOpen && (
                <div className="wordlist-body">
                  <div className="word-head">
                    <Ipa word={w} />
                    <Say text={w.english} />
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
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {filtered.length > limit && (
        <button className="btn-secondary wordlist-more" onClick={() => keep({ limit: limit + PAGE })}>
          続きを見る（残り {filtered.length - limit} 語）
        </button>
      )}
      </>
      )}
    </div>
  );
}
