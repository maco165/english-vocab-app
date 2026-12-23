import { useEffect, useLayoutEffect, useRef, useState } from "react";
import grammar from "../data/grammar";
import { isFocus } from "../data/focus";
import { MAP_STAGES, ROLES, shortTitle } from "../data/grammarRoles";
import { isDone } from "../utils/grammarGoals";
import Breakdown from "./Breakdown";
import { CheckIcon } from "./icons";
import "./GrammarMap.css";

const byId = new Map(grammar.map((g) => [g.id, g]));
const EDGES = grammar.flatMap((g) => g.needs.map((n) => [n.id, g.id]));

// その文法までに通る道 (先に要るものを全部たどる)
function road(id, found = new Set()) {
  for (const n of byId.get(id).needs) {
    if (found.has(n.id)) continue;
    found.add(n.id);
    road(n.id, found);
  }
  return found;
}

// 学ぶ順番の地図。上から下へ進む。trail の最後が、いま開いている文法
export default function GrammarMap({ done, nextId, role, focus, trail, onTrail, onPractice, onTalk }) {
  const box = useRef(null);
  const [lines, setLines] = useState([]);
  const current = trail.at(-1) ?? null;
  const before = current ? road(current) : new Set();
  const moved = useRef(false);

  // 丸の位置を測って線を引く。幅が変わったときと、分解の欄が開いたときに測り直す
  useLayoutEffect(() => {
    const measure = () => {
      const base = box.current.getBoundingClientRect();
      const at = new Map([...box.current.querySelectorAll("[data-id]")].map((el) => [Number(el.dataset.id), el.getBoundingClientRect()]));
      setLines(EDGES.map(([a, b]) => {
        const [p, q] = [at.get(a), at.get(b)];
        const [x1, y1, x2, y2] = [p.left + p.width / 2 - base.left, p.bottom - base.top, q.left + q.width / 2 - base.left, q.top - base.top];
        const bend = (y2 - y1) / 2;
        return { a, b, d: `M${x1} ${y1}C${x1} ${y1 + bend} ${x2} ${y2 - bend} ${x2} ${y2}` };
      }));
    };
    const watch = new ResizeObserver(measure);
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  // 前へ戻る・先へ進むときは、地図の上でもそこへ動く。開いた直後は動かさない
  useEffect(() => {
    if (moved.current) document.getElementById(`map-${current}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [current]);
  const go = (next) => {
    moved.current = true;
    onTrail(next);
  };

  const onRoad = ({ a, b }) => before.has(a) && (b === current || before.has(b));
  return (
    <div className="map-of-grammar" ref={box}>
      <svg aria-hidden="true">
        {lines.filter((l) => !onRoad(l)).map((l) => <path key={`${l.a}-${l.b}`} d={l.d} />)}
        {lines.filter(onRoad).map((l) => <path key={`${l.a}-${l.b}`} className="is-road" d={l.d} />)}
      </svg>
      {MAP_STAGES.map(([stage, label]) => {
        const items = grammar.filter((g) => g.stage === stage);
        return (
          <section key={stage}>
            <h2>
              {label}
              <small>
                {items.filter((g) => isDone(g, done)).length} / {items.length}
              </small>
            </h2>
            {[...new Set(items.map((g) => g.row))].map((row) => (
              <div key={row} className="map-row">
                {items.filter((g) => g.row === row).map((g) => {
                  const ok = isDone(g, done);
                  const state = [
                    g.id === current && "is-current",
                    ok && "is-done",
                    before.has(g.id) && "is-before",
                    ((role !== "all" && g.role !== role) || (focus && !isFocus(g.id, focus))) && "is-dim",
                  ];
                  return (
                    <button
                      key={g.id}
                      id={`map-${g.id}`}
                      data-id={g.id}
                      className={state.filter(Boolean).join(" ")}
                      aria-expanded={g.id === current}
                      title={ROLES[g.role].label}
                      onClick={() => go(g.id === current ? [] : [g.id])}
                    >
                      {ok && <CheckIcon size={16} />}
                      {shortTitle(g)}
                      {g.id === nextId && <small>次はここ</small>}
                    </button>
                  );
                })}
                {items.some((g) => g.row === row && g.id === current) && (
                  <div className="map-panel">
                    <Breakdown trail={trail} onTrail={go} onPractice={onPractice} onTalk={onTalk} />
                  </div>
                )}
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}
