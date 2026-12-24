import { COVERAGE, LEVELS } from "../data/coverage";
import { growth, INTERVALS } from "../utils/srs";
import "../charts.css";

const STAGES = ["やり直し中", ...INTERVALS.map((d) => `次は ${d} 日後`), "覚えた"];
const TALK = COVERAGE.find((c) => c.name === "会話").known;

function Growth({ counts }) {
  const [W, H, R, T, B] = [400, 170, 90, 20, 28];
  const top = counts.at(-1);
  const x = (i) => (i / (counts.length - 1)) * (W - R - 8) + 8;
  const y = (n) => T + (1 - n / top) * (H - T - B);
  const line = counts.map((n, i) => `${x(i).toFixed(1)} ${y(n).toFixed(1)}`).join("L");
  return (
    <svg className="chart-lines" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`学び始めた語は、${counts.length} 日で ${top} 語`}>
      <path className="grid" d={`M8 ${H - B}H${W - R}`} />
      <path className="area c1" d={`M${line}V${H - B}H8Z`} />
      <path className="c1" d={`M${line}`} />
      <circle className="c1" cx={x(counts.length - 1)} cy={y(top)} r="5" />
      <text className="name" x={W - R + 10} y={y(top) + 5}>
        {top.toLocaleString()} 語
      </text>
      <text x="8" y={H - 8}>
        {counts.length - 1} 日前
      </text>
      <text x={W - R} y={H - 8} textAnchor="end">
        今日
      </text>
    </svg>
  );
}

// 覚え具合、積み上げ、次の目安
export default function WordGraphs({ states, today }) {
  if (states.size === 0) return null;
  const counts = STAGES.map((_, stage) => [...states.values()].filter((s) => s.stage === stage).length);
  const most = Math.max(...counts);
  const days = growth(states, today);
  const next = LEVELS.findIndex((l) => l.words > states.size);
  return (
    <section className="summary-card">
      <h2>学び始めた {states.size.toLocaleString()} 語の、いま</h2>
      <p>正解するたびに、次に出るまでの日が延びます。下の段ほど、長く覚えていられる語です。</p>
      <ul className="chart-bars">
        {STAGES.map((name, i) => (
          <li key={name} className={i === 0 ? "c2" : undefined}>
            <b>{name}</b>
            <div style={{ "--v": counts[i] / most }}>
              {counts[i] > 0 && <i />}
              <span>{counts[i]} 語</span>
            </div>
          </li>
        ))}
      </ul>
      {days.length > 1 && <Growth counts={days} />}
      {next >= 0 && (
        <p className="progress-next">
          あと <b>{(LEVELS[next].words - states.size).toLocaleString()}</b> 語で、{LEVELS[next].label}の {LEVELS[next].words.toLocaleString()} 語。会話の語の {Math.round(TALK[next])}% に当たります。
          <a href="how-many-words/">みんなは何語知っている？</a>
        </p>
      )}
    </section>
  );
}
