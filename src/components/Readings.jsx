import "./Readings.css";

// 読み物への入口。art は中身を表す小さな絵 (幅 200、高さ 84)
const READINGS = [
  {
    href: "overlap/",
    title: "試験と実際の英語の重なり",
    note: "会話の 86% は、学校・TOEIC・TOEFL の重なる所。どの文法を重点的にやるかも。",
    art: (
      <>
        <circle className="c1" cx="100" cy="31" r="28" />
        <circle className="c2" cx="84" cy="53" r="28" />
        <circle className="c3" cx="116" cy="53" r="28" />
      </>
    ),
  },
  {
    href: "how-many-words/",
    title: "何語覚えればよい？",
    note: "2,400 語で、会話の 94%。みんなが実際に何語知っているかも。",
    art: (
      <>
        <path className="line base" d="M24 76H176" />
        <path className="line c1" d="M24 70C44 30 70 18 176 10" />
        <circle className="solid c2" cx="70" cy="26" r="7" />
      </>
    ),
  },
  {
    href: "countries/",
    title: "日本とほかの国の、差と共通点",
    note: "始める学年、授業の時間、習う語の数、知っている語の数を並べました。",
    art: (
      <>
        {[14, 33, 52, 71].map((y) => (
          <path key={y} className="line base" d={`M24 ${y}H176`} />
        ))}
        <circle className="solid c1" cx="146" cy="14" r="7" />
        <circle className="solid c1" cx="112" cy="33" r="7" />
        <circle className="solid c1" cx="128" cy="52" r="7" />
        <circle className="solid c2" cx="62" cy="71" r="7" />
      </>
    ),
  },
  {
    href: "connect/",
    title: "何とつなげると覚えやすい？",
    note: "語源・絵・場面・カタカナ語。効くつなげ方と、逆効果になるつなげ方。",
    art: (
      <>
        <path className="line base" d="M100 42L44 18M100 42L156 18M100 42L44 68M100 42L156 68" />
        <circle className="solid c2" cx="100" cy="42" r="15" />
        <circle className="solid c1" cx="44" cy="18" r="10" />
        <circle className="solid c3" cx="156" cy="18" r="10" />
        <circle className="solid c3" cx="44" cy="68" r="10" />
        <circle className="solid c1" cx="156" cy="68" r="10" />
      </>
    ),
  },
  {
    href: "japanese-learners/",
    title: "日本人がつまずきやすい所",
    note: "語順・説明の位置・主語などを、6 つの言語で比べます。",
    art: (
      <>
        <path className="line base" d="M114 27L152 57M152 27L104 57" />
        <rect className="solid" x="22" y="7" width="44" height="20" rx="7" />
        <rect className="solid c3" x="74" y="7" width="62" height="20" rx="7" />
        <rect className="solid c2" x="144" y="7" width="34" height="20" rx="7" />
        <rect className="solid" x="22" y="57" width="44" height="20" rx="7" />
        <rect className="solid c2" x="74" y="57" width="40" height="20" rx="7" />
        <rect className="solid c3" x="122" y="57" width="56" height="20" rx="7" />
      </>
    ),
  },
  {
    href: "pronunciation/",
    title: "発音の進め方",
    note: "先に直す 5 つの音を、横から見た口の図で。",
    art: (
      <>
        <text x="48" y="58">l</text>
        <text x="112" y="58">r</text>
        <path className="line c3" d="M70 26Q84 42 70 58M144 26Q158 42 144 58M156 16Q178 42 156 68" />
      </>
    ),
  },
  {
    href: "imagery/",
    title: "イメージの使い方",
    note: "前置詞の図と、絵や場面で覚えるとよい所。",
    art: (
      <>
        <rect className="line base" x="30" y="16" width="52" height="52" rx="8" />
        <circle className="solid c2" cx="56" cy="42" r="9" />
        <path className="line base" d="M116 56H176" />
        <circle className="solid c2" cx="146" cy="44" r="9" />
      </>
    ),
  },
];

export default function Readings() {
  return (
    <section className="readings">
      <h2>学ぶ前に、知っておくと楽なこと。</h2>
      <div className="readings-cards">
        {READINGS.map((r) => (
          <a key={r.href} className="fact-card" href={r.href}>
            <svg viewBox="0 0 200 84" aria-hidden="true">
              {r.art}
            </svg>
            <strong>{r.title}</strong>
            <small>{r.note}</small>
          </a>
        ))}
      </div>
    </section>
  );
}
