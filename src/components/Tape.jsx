import "./Tape.css";

const X = [24, 150, 240];

// 足元から次の印まで引く線。その先は点線のまま見せない。marks は印の名前、to は線を引く先の番号
export default function Tape({ marks, to }) {
  return (
    <svg className="tape" viewBox="0 0 340 84" role="img" aria-label={marks.filter(Boolean).join("、")}>
      <path className="tape-far" d="M24 46H336" />
      <path className="tape-ink" d={`M24 46H${X[to]}`} pathLength="1" />
      {marks.map(
        (name, i) =>
          name && (
            <g key={name} className="tape-mark" style={{ animationDelay: `${i * 0.7}s` }}>
              <circle cx={X[i]} cy="46" r="9" />
              <text x={i === 0 ? 10 : X[i]} y={i % 2 ? 22 : 76} textAnchor={i === 0 ? "start" : "middle"}>
                {name}
              </text>
            </g>
          )
      )}
    </svg>
  );
}
