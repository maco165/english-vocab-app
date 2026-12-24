// アプリの中のリンク。ふつうに押したら画面だけを替え、新しいタブで開く操作はブラウザに任せる
export const follow = (go) => (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  go();
};
