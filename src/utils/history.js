import { useRef, useState } from "react";
import { toUrl } from "./route.js";

// ブラウザの「戻る」のための、履歴の扱い
const { history, location } = window;

// Safari は短い間に何度も書き換えると断る。そのときは、履歴に残らないだけで画面は動く
function write(method, state, url) {
  try {
    history[method](state, "", url);
  } catch (e) {
    console.warn(e);
  }
}

// 別の画面へ移る。いまと同じ URL へ移るときと、出題中は、履歴を増やさずに置き換える
export function move(to) {
  const url = new URL(toUrl(to), location.href).href;
  const same = url === location.href;
  if (same && history.state?.running) return leaveRun();
  return write(same || history.state?.running ? "replaceState" : "pushState", null, url);
}

// 同じ画面の中で次へ進む (意味の地図 → 単語など)。「戻る」で、いまの状態に戻れる
export const push = (to) => write("pushState", history.state, toUrl(to));

// 出題を始める・やめる。出題の途中でも「戻る」で、始めた画面に戻れる
export const startRun = () => history.state?.running || write("pushState", { running: true });
export const leaveRun = () => history.back();

// 画面の中の状態 (検索の語、開いている項目など) を、履歴のいまの所に結び付けて持つ。
// 「戻る」や再読み込みで、離れたときと同じ状態で開く。持つのは、使う人が変えた所だけ
export function useKept(initial) {
  const [kept, setKept] = useState(() => history.state?.kept ?? {});
  const latest = useRef(kept);
  const keep = (patch) => {
    latest.current = { ...latest.current, ...patch };
    write("replaceState", { ...history.state, kept: latest.current });
    setKept(latest.current);
  };
  return [{ ...initial, ...kept }, keep];
}
