// 前もって作った音声 (public/audio/<鍵>.mp3) の決まり。鍵は、声の名前と英文から決まる
export const VOICES = ["af_heart", "am_michael", "bf_emma", "bm_george"]; // Kokoro-82M の声。米・女 / 米・男 / 英・女 / 英・男

// FNV-1a (32 ビット)。scripts/make-audio.py と同じ計算
export function audioKey(voice, text) {
  let h = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(`${voice}|${text}`)) h = Math.imul(h ^ byte, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
}

export const voiceOf = (who) => Math.max(0, "ABC".indexOf(who ?? "A"));
export const READING_VOICE = { tech: 1, exam: 0, admire: 2 }; // 会話でない文章を読む声
