import { speak } from "../utils/speak";
import { SpeakerIcon } from "./icons";
import "./Say.css";

// 英語の横に置く「聞く」ボタン
export default function Say({ text, label = text, voice = 0 }) {
  return (
    <button type="button" className="say" aria-label={`${label} を聞く`} onClick={() => speak(text, { voice })}>
      <SpeakerIcon size={18} />
    </button>
  );
}
