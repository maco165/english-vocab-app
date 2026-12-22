import { useState } from "react";
import { seedOf } from "../data/paths";
import { seedPrompt } from "../utils/askAi";
import { dayOf } from "../utils/srs";
import AskAi from "./AskAi";
import { SeedIcon, SpeakerIcon } from "./icons";
import "./Seed.css";

// 端末の読み上げ。使えない端末ではボタンを出さない
const canSpeak = "speechSynthesis" in window;
function speak(text) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

// 学習のタネ。1 日 1 つ、本物の英語で試すこと。path を変えるときは key も変える
export default function Seed({ path }) {
  const [first] = useState(() => path.seeds.indexOf(seedOf(path, dayOf(Date.now()))));
  const [at, setAt] = useState(first);
  const [open, setOpen] = useState(false);
  const seed = path.seeds[at];
  const more = () => {
    setAt((at + 1) % path.seeds.length);
    setOpen(false);
  };
  return (
    <div className="seed">
      <p className="seed-label">
        <SeedIcon size={18} />
        {at === first ? "今日のタネ" : "ほかのタネ"}
      </p>
      <p className="seed-en" lang="en">
        {seed.en}
      </p>
      {open ? (
        <div className="seed-body" role="status">
          <p className="seed-ja">{seed.ja}</p>
          <p>{seed.point}</p>
          <p className="fact-so">
            <b>試す</b> {seed.action}
          </p>
          <AskAi text={seedPrompt(path, seed)} />
        </div>
      ) : (
        <p className="seed-think">{path.aim === "speak" ? "どんなときに使う一言か、考えてから開いてください。" : "意味を考えてから、開いてください。"}</p>
      )}
      <div className="seed-actions">
        {!open && (
          <button className="btn-primary" onClick={() => setOpen(true)}>
            意味と、試すことを見る
          </button>
        )}
        {canSpeak && path.aim === "speak" && (
          <button className="btn-secondary" onClick={() => speak(seed.en)}>
            <SpeakerIcon size={18} />
            聞く
          </button>
        )}
        <button className="btn-secondary" onClick={more}>
          ほかのタネ
        </button>
      </div>
    </div>
  );
}
