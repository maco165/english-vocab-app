// 学ぶ予定をカレンダーに入れる .ics (RFC 5545)。中身はサイトの URL と短い文だけで、記録は入れない。
// 時刻は時刻帯を付けない「その端末の時刻」で書く (3.3.5 の FORM #1)。

const SITE = "https://maco165.github.io/english-vocab-app/";
const BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
const pad = (n) => String(n).padStart(2, "0");
const stamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;

// time は HH:MM、days は Date#getDay の番号。最初の予定は、今より後で days に当たる日
export function studyPlanIcs({ time, days, now, uid }) {
  const [h, m] = time.split(":").map(Number);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
  while (start <= now || !days.includes(start.getDay())) start.setDate(start.getDate() + 1);
  const end = new Date(start.getTime() + 15 * 60000);
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//maco165//english-vocab-app//JA",
      "BEGIN:VEVENT",
      `UID:${uid}@english-vocab-app`,
      `DTSTAMP:${now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "")}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      days.length === 7 ? "RRULE:FREQ=DAILY" : `RRULE:FREQ=WEEKLY;BYDAY=${days.map((d) => BYDAY[d]).join()}`,
      "SUMMARY:Engle 英単語で今日の分",
      `URL:${SITE}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n") + "\r\n"
  );
}
