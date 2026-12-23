import { Etymology, Ipa, WordLinks, WordTags, TechNote, Tip } from "./WordFacts";
import { ArrowIcon } from "./icons";
import "./Today.css";

// 新しい単語を、クイズの前に見て覚える画面
export default function NewWords({ words: list, onNext }) {
  return (
    <div className="new-words">
      <div className="page-header">
        <h1>新しい単語</h1>
        <span className="page-count">{list.length} 語</span>
      </div>
      <p className="new-words-lead">ひととおり見てから、クイズで確かめます。</p>
      <ol className="new-words-items">
        {list.map((w) => (
          <li key={w.id} className="word-card new-word">
            <div className="word-head">
              <span className="word-en">{w.english}</span>
              <Ipa word={w} />
              <span className="word-ja">{w.japanese}</span>
            </div>
            <WordTags word={w} />
            <TechNote word={w} />
            <Tip word={w} />
            <div>
              <p className="word-example">{w.example}</p>
              <p className="word-example-ja">{w.exampleJa}</p>
            </div>
            <WordLinks word={w} />
            <Etymology word={w} />
          </li>
        ))}
      </ol>
      <button className="btn-primary new-words-next" onClick={onNext}>
        クイズへ
        <ArrowIcon size={18} />
      </button>
    </div>
  );
}
