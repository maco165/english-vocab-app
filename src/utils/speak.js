// 英語を鳴らす。前もって作った音声 (scripts/audio-list.mjs の文は全部ある) を、押したときに 1 本だけ読み込む
import { pickVoice } from "./deviceVoice";
import { getSettings, saveSettings } from "./settings";
import { audioKey, VOICES } from "./voice";

const hasSynth = typeof window !== "undefined" && "speechSynthesis" in window;
if (hasSynth) window.speechSynthesis.getVoices(); // Chrome は 1 回目に空を返し、そのあとで一覧を読み込む

let playing = null; // 鳴らしている音声
let unsaved = null; // 設定を保存できない端末で選んだ速さ

const speedNow = () => unsaved ?? getSettings().speed;

// 読み上げの速さを選び直す。鳴っている音声にはすぐ、端末の読み上げには次の文から効く
export function setSpeed(speed) {
  try {
    saveSettings({ ...getSettings(), speed });
    unsaved = null;
  } catch {
    unsaved = speed;
  }
  if (playing) playing.playbackRate = speed;
}

export function stopSpeaking() {
  if (playing) {
    playing.onended = null;
    playing.pause();
    playing = null;
  }
  if (hasSynth) window.speechSynthesis.cancel();
}

function synthesize(text, rate, voice, onEnd) {
  if (!hasSynth) return;
  const u = new SpeechSynthesisUtterance(text);
  u.voice = pickVoice(window.speechSynthesis.getVoices(), voice) ?? null;
  u.lang = u.voice?.lang ?? "en-US";
  u.rate = rate * speedNow();
  if (onEnd) u.onend = onEnd;
  window.speechSynthesis.speak(u);
}

// voice は VOICES の番号。会話では話す人ごとに、聞き分けでは問題ごとに変える
export function speak(text, { rate = 0.9, voice = 0, onEnd } = {}) {
  stopSpeaking();
  const audio = new Audio(`${import.meta.env.BASE_URL}audio/${audioKey(VOICES[voice % VOICES.length], text)}.mp3`);
  // 速さだけを変え、声の高さは変えない
  audio.preservesPitch = true;
  audio.defaultPlaybackRate = speedNow();
  audio.playbackRate = speedNow();
  playing = audio;
  audio.onended = () => {
    playing = null;
    onEnd?.();
  };
  // つながらないなどで読み込めなければ、端末の読み上げに切り替える
  audio.play().catch(() => playing === audio && synthesize(text, rate, voice, onEnd));
}
