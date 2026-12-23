// 端末の読み上げ。音声はどこにも送らない (端末によっては、声の種類により OS の側で通信することがある)
export const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

// voice は 0 か 1。会話のときに、話す人ごとに声を変える
export function speak(text, { rate = 0.9, voice = 0, onEnd } = {}) {
  if (!canSpeak) return;
  const u = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
  if (voices.length > 0) u.voice = voices[voice % voices.length];
  u.lang = u.voice?.lang ?? "en-US";
  u.rate = rate;
  if (onEnd) u.onend = onEnd;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}
