import "./Scene.css";

// 絵。人と動物は役割の場所に立つだけなので、同じ人のまま役割が変わると、CSS の transition で場所を移る。

const Label = ({ y = 44, children }) => (
  <text y={y} className="scene-label">
    {children}
  </text>
);

function Human({ shirt, hair, children }) {
  return (
    <>
      <path d="M-13 30v-14a13 13 0 0 1 26 0v14z" fill={shirt} />
      <circle cy="-8" r="11" fill="#F6CFB2" />
      <path d="M-11.5 -9a11.5 11.5 0 0 1 23 0q-6 -5 -11.5 -5t-11.5 5z" fill={hair} />
      <circle cx="-4" cy="-6" r="1.3" fill="#2A2733" />
      <circle cx="4" cy="-6" r="1.3" fill="#2A2733" />
      {children}
    </>
  );
}

const CAST = {
  sato: (
    <>
      <Human shirt="#4A6FA5" hair="#55505E">
        <g fill="none" stroke="#2A2733" strokeWidth="1.2">
          <circle cx="-4" cy="-6" r="3.6" />
          <circle cx="4" cy="-6" r="3.6" />
        </g>
        <path d="M-2 4h4l-1 14h-2z" fill="#C9461F" />
      </Human>
      <Label>佐藤先生</Label>
    </>
  ),
  kids: (
    <>
      <g transform="translate(-11 3) scale(.82)">
        <Human shirt="#E0AC55" hair="#5B3A29" />
      </g>
      <g transform="translate(11 3) scale(.82)">
        <Human shirt="#5CA995" hair="#2A2733" />
      </g>
      <Label>生徒</Label>
    </>
  ),
  her: (
    <>
      <Human shirt="#C9461F" hair="#5B3A29" />
      <Label>彼女</Label>
    </>
  ),
  dog: (
    <>
      <path d="M-20 4q0-9 9-9h20q9 0 9 9v7h-38z" fill="#B98554" />
      <path d="M-17 10v13M-9 10v13M8 10v13M15 10v13" stroke="#B98554" strokeWidth="5" strokeLinecap="round" />
      <circle cx="21" cy="-9" r="10" fill="#B98554" />
      <path d="M14 -17q-5 4 -2 13" stroke="#7D5532" strokeWidth="6" strokeLinecap="round" fill="none" />
      <circle cx="24" cy="-11" r="1.5" fill="#2A2733" />
      <circle cx="31" cy="-7" r="2" fill="#2A2733" />
      <path d="M-19 0q-9-4-8-13" stroke="#B98554" strokeWidth="4" strokeLinecap="round" fill="none" />
      <Label y={40}>犬</Label>
    </>
  ),
  cat: (
    <>
      <path d="M-18 5q0-8 8-8h17q8 0 8 8v5h-33z" fill="#8C8798" />
      <path d="M-15 9v13M-8 9v13M6 9v13M12 9v13" stroke="#8C8798" strokeWidth="4" strokeLinecap="round" />
      <path d="M9 -13l1 -9 6 5h5l6 -5 1 9q0 12 -9.5 12t-9.5 -12z" fill="#8C8798" />
      <circle cx="15" cy="-10" r="1.4" fill="#2A2733" />
      <circle cx="22" cy="-10" r="1.4" fill="#2A2733" />
      <path d="M-17 2q-10-6-4-20" stroke="#8C8798" strokeWidth="4" strokeLinecap="round" fill="none" />
      <Label y={40}>ネコ</Label>
    </>
  ),
};
const NAME = { sato: "佐藤先生", kids: "生徒", dog: "犬", cat: "ネコ" };

const Who = ({ who, x, y, size = 0.95 }) => (
  <g className="scene-who" style={{ transform: `translate(${x}px, ${y}px) scale(${size})` }}>
    {CAST[who]}
  </g>
);
const Caption = ({ x, children }) => (
  <text x={x} y="16" className="scene-caption">
    {children}
  </text>
);
const Then = () => <path className="scene-line" d="M151 66h16m-6-6l6 6-6 6" />;

function School({ teacher, learner, winner }) {
  return (
    <>
      <Caption x={74}>教える</Caption>
      <Caption x={246}>賞をもらう</Caption>
      <rect x="8" y="26" width="46" height="34" rx="4" fill="#2F6458" />
      <path d="M15 38h26M15 46h18" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      <Who key={`left-${[teacher, learner].sort()[0]}`} who={[teacher, learner].sort()[0]} x={teacher < learner ? 66 : 118} y={72} />
      <Who key={`left-${[teacher, learner].sort()[1]}`} who={[teacher, learner].sort()[1]} x={teacher < learner ? 118 : 66} y={72} />
      <Then />
      <path d="M206 114h80v6h-80z" fill="#E0AC55" />
      <path d="M270 38h22v8q0 11 -11 11t-11 -11zM279 57h4v8h-4zM274 65h14v4h-14z" fill="#E0AC55" />
      <Who key={`win-${winner}`} who={winner} x={240} y={66} />
    </>
  );
}

function Chase({ chaser, chased, runner }) {
  const [a, b] = [chaser, chased].sort();
  return (
    <>
      <Caption x={74}>追いかける</Caption>
      <Caption x={246}>逃げる</Caption>
      <Who key={`left-${a}`} who={a} x={a === chaser ? 34 : 112} y={74} size={0.82} />
      <Who key={`left-${b}`} who={b} x={b === chaser ? 34 : 112} y={74} size={0.82} />
      <Then />
      <path className="scene-wind" d="M186 62h18M182 74h20M188 86h14" />
      <Who key={`run-${runner}`} who={runner} x={246} y={74} />
    </>
  );
}

function Shop({ how }) {
  const at = { own: [160, 64, 0.9], dash: [54, 72, 0.95], eat: [140, 70, 0.85] }[how];
  return (
    <>
      {how === "dash" && <path className="scene-wind" d="M8 62h18M4 74h20M10 86h14" />}
      {how === "dash" && <path className="scene-line" d="M76 74h16m-6-6l6 6-6 6" />}
      <path d="M100 34h120v80H100z" fill="#FFF4DC" />
      <path d="M92 34h136l-8-16H100z" fill="#C9461F" />
      <text x="160" y="31" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff" fontFamily="var(--font-en)">
        RESTAURANT
      </text>
      {how === "eat" && (
        <>
          <path d="M156 92h50v6h-50zM178 98h6v16h-6z" fill="#B98554" />
          <path d="M166 90a15 7 0 0 0 30 0z" fill="#fff" stroke="#6B6577" strokeWidth="2" />
        </>
      )}
      <Who key="her" who="her" x={at[0]} y={at[1]} size={at[2]} />
      {how === "own" && (
        <>
          <path d="M110 84h100v30H110z" fill="#B98554" />
          <text x="160" y="103" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">
            店主
          </text>
        </>
      )}
    </>
  );
}

const SCENES = { school: School, chase: Chase, shop: Shop };

function describe(p) {
  if (p.scene === "school") return `${NAME[p.teacher]}が${NAME[p.learner]}に教え、${NAME[p.winner]}が賞をもらう`;
  if (p.scene === "chase") return `${NAME[p.chaser]}が${NAME[p.chased]}を追いかけ、${NAME[p.runner]}が逃げる`;
  return { own: "彼女がレストランの店主をしている", dash: "彼女がレストランへ走っている", eat: "彼女がレストランで食べている" }[p.how];
}

export default function Scene({ pic }) {
  const Picture = SCENES[pic.scene];
  return (
    <svg className="scene" viewBox="0 0 320 128" role="img" aria-label={describe(pic)}>
      <Picture {...pic} />
    </svg>
  );
}
