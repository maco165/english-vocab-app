-- data/*.csv を検査するための表。ビルドのたびにメモリの中に作り、終わると消える。
-- 表の名前は CSV のファイル名、列の並びは CSV の見出しと同じにする。

CREATE TABLE words (
  id   INTEGER PRIMARY KEY CHECK (id > 0),
  word TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK (word <> '' AND word = trim(word))
) STRICT;

-- 1 行に 1 つの意味。no は 1 からの連番で、1 が最初に出す意味。
CREATE TABLE senses (
  word_id    INTEGER NOT NULL REFERENCES words (id),
  no         INTEGER NOT NULL CHECK (no > 0),
  ja         TEXT NOT NULL CHECK (ja <> '' AND ja = trim(ja)),
  example    TEXT NOT NULL CHECK (example <> '' AND example = trim(example)),
  example_ja TEXT NOT NULL CHECK (example_ja <> '' AND example_ja = trim(example_ja)),
  PRIMARY KEY (word_id, no)
) STRICT;

-- 使うのをやめた id。ブラウザに残る古い回答記録を、今の単語に読み替える。
CREATE TABLE aliases (
  old_id  INTEGER PRIMARY KEY,
  word_id INTEGER NOT NULL REFERENCES words (id)
) STRICT;
