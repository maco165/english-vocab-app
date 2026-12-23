import grammar from "../data/grammar";
import { perHundred } from "../data/focus";
import { ROLES, shortTitle } from "../data/grammarRoles";
import { USAGE } from "../data/usage";
import { grammarPrompt } from "../utils/askAi";
import AskAi from "./AskAi";
import { ArrowIcon } from "./icons";
import "./Breakdown.css";

const byId = new Map(grammar.map((g) => [g.id, g]));

// 例文を部品に分け、どこでどの文法が使われているかを見せる。分からない部品を押すと、先に要る文法へ戻る。
// trail は、たどってきた文法の id。最後がいま見ているもの
export default function Breakdown({ trail, onTrail, onPractice, onTalk }) {
  const g = byId.get(trail.at(-1));
  const from = trail.length > 1 ? byId.get(trail.at(-2)) : null;
  // 同じ文法へ 2 回戻ったら、そこまでの道を残す
  const back = (id) => onTrail(trail.includes(id) ? trail.slice(0, trail.indexOf(id) + 1) : [...trail, id]);
  return (
    <div className="breakdown">
      {from && (
        <p className="breakdown-trail">
          {trail.slice(0, -1).map((id) => (
            <span key={id}>{shortTitle(byId.get(id))} → </span>
          ))}
          <b>{shortTitle(g)}</b>
        </p>
      )}
      <div className="breakdown-head">
        <h3>{shortTitle(g)}</h3>
        <span>{ROLES[g.role].label}</span>
      </div>
      <p className="breakdown-what">{g.explanation}</p>
      {USAGE[g.id] && (
        <p className="breakdown-usage">
          実際の英文 100 文のうち、会話で <b>{perHundred(USAGE[g.id][0])}</b> 文、ニュースで <b>{perHundred(USAGE[g.id][2])}</b> 文に出ます。
        </p>
      )}
      <div className="breakdown-parts">
        {g.parts.map((p, i) =>
          p.uses === g.id ? (
            <span key={i} className="is-self">
              <b lang="en">{p.en}</b>
              <small>{p.note}</small>
            </span>
          ) : (
            <button key={i} onClick={() => back(p.uses)} aria-label={`${p.en}: ${p.note}。${shortTitle(byId.get(p.uses))}に戻る`}>
              <b lang="en">{p.en}</b>
              <small>{p.note}</small>
              <em>{shortTitle(byId.get(p.uses))}</em>
            </button>
          )
        )}
      </div>
      <p className="breakdown-ja">{g.examples[g.partsExample].ja}</p>
      {g.needs.length > 0 && (
        <div className="breakdown-needs">
          <p>分からないときは、少し前へ</p>
          {g.needs.map((n) => (
            <button key={n.id} onClick={() => back(n.id)}>
              <b>← {shortTitle(byId.get(n.id))}</b>
              <small>{n.why}</small>
            </button>
          ))}
        </div>
      )}
      <div className="breakdown-actions">
        {from && (
          <button className="btn-primary" onClick={() => onTrail(trail.slice(0, -1))}>
            分かった。「{shortTitle(from)}」へ
            <ArrowIcon size={18} />
          </button>
        )}
        {onPractice && (
          <button className={from ? "btn-secondary" : "btn-primary"} onClick={() => onPractice(g.id)}>
            並べて確かめる
          </button>
        )}
        {onTalk && (
          <button className="btn-secondary" onClick={() => onTalk(g.id)}>
            会話で使う
          </button>
        )}
        {onPractice && <AskAi text={grammarPrompt(g)} />}
      </div>
    </div>
  );
}
