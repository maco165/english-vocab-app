import { useEffect, useState } from "react";
import grammar from "../data/grammar";
import { guidesForGrammar } from "../utils/guides";
import GuideLinks from "./GuideLinks";
import { STAGE_LABEL } from "../utils/exams";
import { ChevronDownIcon, ChevronUpIcon, SearchIcon } from "./icons";
import "./GrammarList.css";

const categories = [...new Set(grammar.map((g) => g.category))];

// "現在形 (Present Simple)" -> ["現在形", "(Present Simple)"]
function splitTitle(title) {
  const m = title.match(/^(.*?)\s*(\([^()]*\))$/);
  return m ? [m[1], m[2]] : [title, null];
}

export default function GrammarList({ initialId = null }) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [stage, setStage] = useState("all");
  const [openId, setOpenId] = useState(initialId);

  useEffect(() => {
    if (initialId) document.getElementById(`grammar-${initialId}`)?.scrollIntoView({ block: "center" });
  }, [initialId]);

  const filtered = grammar.filter((g) => {
    const matchCategory =
      activeCategory === "all" || g.category === activeCategory;
    const matchSearch =
      search === "" ||
      g.title.toLowerCase().includes(search.toLowerCase()) ||
      g.explanation.includes(search) ||
      g.category.includes(search);
    return matchCategory && matchSearch && (stage === "all" || g.stage === stage);
  });

  return (
    <div className="grammar">
      <div className="page-header grammar-header">
        <h1>文法一覧</h1>
        <span className="page-count grammar-count">{filtered.length} / {grammar.length} 項目</span>
      </div>

      <div className="search-box">
        <SearchIcon size={20} />
        <input
          className="grammar-search"
          type="text"
          placeholder="文法を検索..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="filter-row" role="group" aria-label="学習指導要領の学校段階で絞る">
        {[["all", "全段階"], ...Object.entries(STAGE_LABEL)].map(([key, label]) => (
          <button
            key={key}
            className={`category-btn ${stage === key ? "active" : ""}`}
            aria-pressed={stage === key}
            onClick={() => setStage(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grammar-categories">
        <button
          className={`category-btn ${activeCategory === "all" ? "active" : ""}`}
          onClick={() => setActiveCategory("all")}
        >
          すべて
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            className={`category-btn ${activeCategory === cat ? "active" : ""}`}
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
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
                onClick={() => setOpenId(isOpen ? null : g.id)}
              >
                <div className="grammar-item-title">
                  <span className="grammar-category-tag">{g.category}</span>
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

                  <div className="grammar-examples">
                    <span className="grammar-examples-label">例文</span>
                    {g.examples.map((ex, i) => (
                      <div key={i} className="grammar-example">
                        <p className="grammar-example-en">{ex.en}</p>
                        <p className="grammar-example-ja">{ex.ja}</p>
                      </div>
                    ))}
                  </div>
                  <GuideLinks chapters={guidesForGrammar(g.id)} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
