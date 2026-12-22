// 重複をまとめて使わなくなった id の記録を、今の単語の記録として数える
export function applyAliases(results, aliases) {
  return results.map((r) =>
    aliases[r.wordId] ? { ...r, wordId: aliases[r.wordId] } : r
  );
}
