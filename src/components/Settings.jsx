import { useEffect, useMemo, useRef, useState } from "react";
import words from "../data/wordIndex";
import { exportText, isDate, DAILY_CHOICES, MAX_IMPORT_BYTES, parseBackup, SPEED_CHOICES } from "../utils/backup";
import { canSpeak, setSpeed, speak } from "../utils/speak";
import { PATHS } from "../data/paths";
import { EXAMS, STARTS } from "../utils/exams";
import { studyPlanIcs } from "../utils/ics";
import { clearPractice, getPractice } from "../utils/practice";
import { cardStates, forecast, isMastered } from "../utils/srs";
import { choosePath, clearFind, clearGrammarDone, getGrammarDone, getGrammarLog, getSettings, saveSettings } from "../utils/settings";
import { getResults, getWordResults, replaceAll, resetResults } from "../utils/storage";
import { applyTheme } from "../utils/theme";
import { ArrowIcon } from "./icons";
import "./Settings.css";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
const COLORS = [["light", "ライト"], ["dark", "ダーク"], ["system", "端末に合わせる"]];
const about = (n) => (n < 100 ? n : Math.round(n / 10) * 10); // 見込みなので、細かい端数は見せない

function download(text, type, name) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function summary(results) {
  const states = cardStates(results);
  const mastered = [...states.values()].filter(isMastered).length;
  return `答えた数 ${results.length} · 学び始めた単語 ${states.size} · 覚えた単語 ${mastered}`;
}

function Choices({ label, value, options, onChange }) {
  return (
    <div className="settings-field" role="group" aria-label={label}>
      <h3>{label}</h3>
      <div className="filter-row">
        {options.map(([key, text]) => (
          <button
            key={key}
            className={`category-btn ${value === key ? "active" : ""}`}
            aria-pressed={value === key}
            onClick={() => onChange(key)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

// 確認の窓。標準の dialog なので、フォーカスの移動と Esc で閉じる動きが付く
function Confirm({ label, action, onAction, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => ref.current.showModal(), []);
  return (
    <dialog ref={ref} className="settings-confirm" aria-label={label} onClose={onClose}>
      {children}
      <div className="settings-actions">
        <button className="btn-secondary" onClick={() => ref.current.close()}>
          やめる
        </button>
        <button
          className="btn-warn"
          onClick={() => {
            onAction();
            ref.current.close();
          }}
        >
          {action}
        </button>
      </div>
    </dialog>
  );
}

const SAMPLE = "Have you been here before?"; // 速さを試す文

function CalendarCard() {
  const [time, setTime] = useState("20:00");
  const [days, setDays] = useState([0, 1, 2, 3, 4, 5, 6]);
  const toggle = (d) => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort());
  return (
    <section className="settings-card">
      <h2>カレンダーに学ぶ予定を入れる</h2>
      <p>
        決めた時刻に 15 分の予定を繰り返す .ics のファイルを作ります。カレンダーのアプリで開くと入ります。記録は含みません。
      </p>
      <label className="settings-line">
        時刻
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      </label>
      <div className="settings-field" role="group" aria-label="曜日">
        <h3>曜日</h3>
        <div className="filter-row">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <button
              key={d}
              className={`category-btn settings-day ${days.includes(d) ? "active" : ""}`}
              aria-pressed={days.includes(d)}
              aria-label={`${WEEKDAYS[d]}曜日`}
              onClick={() => toggle(d)}
            >
              {WEEKDAYS[d]}
            </button>
          ))}
        </div>
      </div>
      <button
        className="btn-secondary"
        disabled={!time || days.length === 0}
        onClick={() =>
          download(
            studyPlanIcs({ time, days, now: new Date(), uid: crypto.randomUUID() }),
            "text/calendar",
            "engle.ics"
          )
        }
      >
        予定を書き出す (.ics)
      </button>
    </section>
  );
}

function RecordsCard({ onReplaced }) {
  const [results, setResults] = useState(getWordResults);
  const [loaded, setLoaded] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [message, setMessage] = useState(null); // { ok, text }

  const onFile = async (e) => {
    const input = e.target;
    const file = input.files[0];
    setLoaded(null);
    setMessage(null);
    if (!file) return;
    const parsed = file.size <= MAX_IMPORT_BYTES ? parseBackup(await file.text()) : null;
    input.value = ""; // 同じファイルをもう一度選べるようにする
    if (parsed) setLoaded(parsed);
    else setMessage({ ok: false, text: "読み込めませんでした。Engle 英単語で書き出した JSON のファイル (5 MB まで) を選んでください。" });
  };

  const replace = () => {
    if (replaceAll(loaded)) {
      setResults(getWordResults());
      setMessage({ ok: true, text: "読み込んだ記録に置き換えました。" });
      onReplaced();
    } else {
      setMessage({ ok: false, text: "ブラウザの容量が足りず、保存できませんでした。今の記録はそのままです。" });
    }
  };

  const reset = () => {
    resetResults();
    clearFind();
    clearGrammarDone();
    clearPractice();
    setResults([]);
    setMessage({ ok: true, text: "記録を消しました。" });
  };

  return (
    <section className="settings-card">
      <h2>記録</h2>
      <p>{summary(results)}</p>
      <p>記録はこのブラウザの中にだけあります。端末を変えるときは、書き出したファイルを新しい端末で読み込みます。</p>
      <div className="settings-actions">
        <button
          className="btn-secondary"
          onClick={() => {
            const now = new Date();
            const day = now.toLocaleDateString("sv-SE");
            download(exportText({ results: getResults(), settings: getSettings(), grammarDone: getGrammarDone(), grammarLog: getGrammarLog(), practice: getPractice() }, now), "application/json", `engle-${day}.json`);
          }}
        >
          記録を書き出す (JSON)
        </button>
        <label className="btn-secondary settings-file">
          記録を読み込む
          <input type="file" accept=".json,application/json" onChange={onFile} />
        </label>
        <button className="btn-danger" onClick={() => setConfirmReset(true)}>
          記録を消す
        </button>
      </div>
      {loaded && (
        <Confirm label="記録の置き換え" action="置き換える" onAction={replace} onClose={() => setLoaded(null)}>
          <p>今の記録と設定を、読み込んだもので置き換えますか？</p>
          <p>読み込んだ記録: {summary(loaded.results)}</p>
        </Confirm>
      )}
      {confirmReset && (
        <Confirm label="記録の消去" action="消す" onAction={reset} onClose={() => setConfirmReset(false)}>
          <p>すべての回答の記録を消しますか？ 設定は残ります。先に書き出しておくと、あとで戻せます。</p>
        </Confirm>
      )}
      <p aria-live="polite" className={message ? (message.ok ? "settings-ok" : "settings-ng") : undefined}>
        {message?.text}
      </p>
    </section>
  );
}

export default function Settings({ onOpen }) {
  const [settings, setSettings] = useState(getSettings);
  const update = (patch) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
    applyTheme();
  };
  const target = EXAMS[settings.exam];
  const count = target ? words.filter(target.learn).length : words.length;
  const { days, perDay } = useMemo(() => forecast(count, settings.dailyNew), [count, settings.dailyNew]);

  return (
    <div className="settings">
      <div className="page-header">
        <h1>設定</h1>
      </div>

      <section className="settings-card">
        <h2>学習の目標</h2>
        <Choices
          label="学ぶ理由"
          value={settings.path}
          options={[["", "決めない"], ...PATHS.map((p) => [p.key, p.label])]}
          onChange={(key) => setSettings(choosePath(PATHS.find((p) => p.key === key)))}
        />
        <p>理由に合わせて、下の「目標の試験・学校・分野」と、復習の向き（話すためなら日本語から英語）も変わります。</p>
        <Choices
          label="1 日の新しい単語"
          value={settings.dailyNew}
          options={DAILY_CHOICES.map((n) => [n, `${n} 語`])}
          onChange={(dailyNew) => update({ dailyNew })}
        />
        <p>
          復習と合わせて、慣れたころで 1 日およそ {Math.round(perDay / 10) * 10} 問です。はじめから数えると、{target ? "目標の" : "全部の"} {count.toLocaleString()} 語を始め終わるまで約{" "}
          {about(days).toLocaleString()} 日かかります。毎日解いて、9 割正解したときの見込みです。
        </p>
        <Choices
          label="週に学ぶ日数"
          value={settings.weeklyDays}
          options={[0, 1, 2, 3, 4, 5, 6, 7].map((n) => [n, n === 0 ? "なし" : `${n} 日`])}
          onChange={(weeklyDays) => update({ weeklyDays })}
        />
        <Choices
          label="目標の試験・学校・分野"
          value={settings.exam}
          options={[["all", "決めない"], ...Object.entries(EXAMS).map(([key, e]) => [key, e.label])]}
          onChange={(exam) => update({ exam })}
        />
        {target?.note && <p>{target.note}</p>}
        <Choices
          label="新しい単語を、どこから始める？"
          value={settings.start}
          options={Object.entries(STARTS)}
          onChange={(start) => update({ start })}
        />
        <p>新しい単語は、易しい順に出します。試験の分類は、公開の語彙リストから推した目安です。</p>
        <label className="settings-line">
          受験日
          <input
            type="date"
            value={settings.examDate}
            onChange={(e) => update({ examDate: isDate(e.target.value) ? e.target.value : "" })}
          />
        </label>
      </section>

      <CalendarCard />

      {canSpeak && (
        <section className="settings-card">
          <h2>読み上げ</h2>
          <Choices
            label="速さ"
            value={settings.speed}
            options={SPEED_CHOICES}
            onChange={(speed) => {
              setSpeed(speed);
              update({ speed });
              speak(SAMPLE);
            }}
          />
          <p>
            選ぶと、<span lang="en">{SAMPLE}</span> と読みます。単語・例文・会話の「聞く」のすべてに効きます。
          </p>
        </section>
      )}

      <section className="settings-card">
        <h2>画面の色</h2>
        <Choices
          label="明るさ"
          value={settings.colorMode}
          options={COLORS}
          onChange={(colorMode) => update({ colorMode })}
        />
      </section>

      <RecordsCard
        onReplaced={() => {
          setSettings(getSettings());
          applyTheme();
        }}
      />

      <div className="settings-actions settings-more">
        <button className="btn-secondary" onClick={() => onOpen("progress")}>
          進み具合
          <ArrowIcon size={16} />
        </button>
        <button className="btn-secondary" onClick={() => onOpen("qa")}>
          使い方と出典 (Q&amp;A)
          <ArrowIcon size={16} />
        </button>
      </div>
    </div>
  );
}
