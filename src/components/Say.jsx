import { canSpeak, speak } from "../utils/speak";
import { SpeakerIcon } from "./icons";
import "./Say.css";

// 英語の横に置く「聞く」ボタン。読み上げの無い端末では出さない
export default function Say({ text, label = text, voice = 0 }) {
  if (!canSpeak) return null;
  return (
    <button type="button" className="say" aria-label={`${label} を聞く`} onClick={() => speak(text, { voice })}>
      <SpeakerIcon size={18} />
    </button>
  );
}
