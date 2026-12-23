import { useEffect, useState } from "react";
import { AREAS, FIELDS } from "../data/fields";
import groups from "../data/groups";
import { knownIds } from "../utils/storage";
import { Group } from "./Meaning";
import { ArrowIcon } from "./icons";
import "./MeaningMap.css";

const byField = Map.groupBy(groups, (g) => g.field);
const idsOf = (list) => new Set(list.flatMap((g) => g.words.map((m) => m.word.id)));
const countIn = (ids, learned) => [...ids].filter((id) => learned.has(id)).length;
const NEAR = 3; // 「あと少しでそろう仲間」に出す数

// 正解した語が 2 つ以上あり、残りが 2 語までの仲間。知っている語につなげると、新しい語が入りやすい
function nearlyDone(learned) {
  return groups
    .map((g) => ({ group: g, left: g.words.filter((m) => !learned.has(m.word.id)).length }))
    .filter(({ group, left }) => left > 0 && left <= 2 && group.words.length - left >= 2)
    .sort((a, b) => a.left - b.left || b.group.words.length - a.group.words.length)
    .slice(0, NEAR);
}

function Key() {
  return (
    <p className="map-key">
      <span className="is-learned">正解した語</span>
      <span>まだの語</span>
    </p>
  );
}

// 意味の地図。全部の語を、意味の近い仲間と分野にまとめて見せる。
// place は、開いている分野 (field) と、次に見せる要素の id (to)
export default function MeaningMap({ place, onMove, onPick }) {
  const [learned] = useState(knownIds);
  const [near] = useState(() => nearlyDone(learned));
  const { field } = place;

  // 押したボタンは画面から消えることがあるので、フォーカスも見せる所へ移す
  useEffect(() => {
    const target = place.to && document.getElementById(place.to);
    if (!target) return;
    if (place.to === "map-title") window.scrollTo(0, 0);
    else target.scrollIntoView({ block: "start" });
    target.focus({ preventScroll: true });
  }, [place]);

  const card = (group) => {
    const id = `group-${group.id}`;
    const pick = (word) => {
      onMove({ field, to: id });
      onPick(word);
    };
    return (
      <div key={id} id={id} className="word-card" tabIndex={-1}>
        <Group group={group} learned={learned} onPick={pick} />
      </div>
    );
  };

  if (field) {
    const list = byField.get(field);
    const ids = idsOf(list);
    return (
      <div className="meaning-map">
        <button className="btn-secondary map-back" onClick={() => onMove({ field: null, to: `field-${field}` })}>
          <ArrowIcon size={16} className="is-back" />
          地図へ戻る
        </button>
        <div className="page-header">
          <h2 id="map-title" tabIndex={-1}>
            {FIELDS[field]}
          </h2>
          <span className="page-count">
            正解した {countIn(ids, learned)} / {ids.size} 語
          </span>
        </div>
        <details className="map-index" open={window.innerWidth >= 640}>
          <summary>{list.length} の仲間から選ぶ</summary>
          <div>
            {list.map((g) => (
              <button key={g.id} onClick={() => onMove({ field, to: `group-${g.id}` })}>
                {g.title}
              </button>
            ))}
          </div>
        </details>
        <Key />
        {list.map(card)}
      </div>
    );
  }
  return (
    <div className="meaning-map">
      <p className="wordlist-note">意味の近い語を、{groups.length} の仲間にまとめました。似た語には、意味合いの違いを 1 行ずつ書いています。</p>
      {near.length > 0 && (
        <section className="map-near">
          <h2>あと少しでそろう仲間</h2>
          <Key />
          {near.map(({ group }) => card(group))}
        </section>
      )}
      {AREAS.map((area) => (
        <section key={area.title} className="map-area">
          <h2>{area.title}</h2>
          <div className="map-fields">
            {Object.entries(area.fields).map(([key, label]) => {
              const ids = idsOf(byField.get(key));
              const done = countIn(ids, learned);
              return (
                <button key={key} id={`field-${key}`} onClick={() => onMove({ field: key, to: "map-title" })}>
                  <b>{label}</b>
                  <span className="map-bar">
                    <i style={{ width: `${(done / ids.size) * 100}%` }} />
                  </span>
                  <span>
                    正解した {done} / {ids.size} 語
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
