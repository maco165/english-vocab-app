// 設定の読み書き。単語データに頼らないので、最初の画面を描く前に読める
import { cleanSettings } from "./backup";

const SETTINGS_KEY = "vocab-settings";

export function getSettings() {
  try {
    return cleanSettings(JSON.parse(localStorage.getItem(SETTINGS_KEY)));
  } catch {
    return cleanSettings(null);
  }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
