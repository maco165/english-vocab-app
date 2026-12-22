-- data/*.csv を検査するための表。ビルドのたびにメモリの中に作り、終わると消える。
-- 表の名前は CSV のファイル名、列の並びは CSV の見出しと同じにする。

CREATE TABLE words (
  id   INTEGER PRIMARY KEY CHECK (id > 0),
  word TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK (word <> '')
) STRICT;

-- 1 行に 1 つの意味。no は 1 からの連番で、1 が最初に出す意味。
CREATE TABLE senses (
  word_id    INTEGER NOT NULL REFERENCES words (id),
  no         INTEGER NOT NULL CHECK (no > 0),
  pos        TEXT NOT NULL CHECK (pos IN ('noun', 'verb', 'adjective', 'adverb', 'preposition', 'conjunction')),
  ja         TEXT NOT NULL CHECK (ja <> ''),
  example    TEXT NOT NULL CHECK (example <> ''),
  example_ja TEXT NOT NULL CHECK (example_ja <> ''),
  PRIMARY KEY (word_id, no)
) STRICT;

-- 使うのをやめた id。ブラウザに残る古い回答記録を、今の単語に読み替える。
CREATE TABLE aliases (
  old_id  INTEGER PRIMARY KEY,
  word_id INTEGER NOT NULL REFERENCES words (id)
) STRICT;

-- 単語どうしの繋がり。向きは無いので、a_id < b_id の 1 行だけを書く。
-- synonym 類義語 / antonym 反意語 / family 派生語 / confusable 綴りの似た語
CREATE TABLE links (
  a_id   INTEGER NOT NULL REFERENCES words (id),
  a_word TEXT NOT NULL, -- 人が読むための写し。words と食い違えば誤り
  b_id   INTEGER NOT NULL REFERENCES words (id),
  b_word TEXT NOT NULL,
  type   TEXT NOT NULL CHECK (type IN ('synonym', 'antonym', 'family', 'confusable')),
  CHECK (a_id < b_id),
  PRIMARY KEY (a_id, b_id, type)
) STRICT;

-- 公開の語彙リストに載っているか (scripts/assign-lists.mjs が作る)。
-- value は CEFR-J と Octanove では CEFR のレベル、ほかはリストの中の順位。
CREATE TABLE lists (
  word_id INTEGER NOT NULL REFERENCES words (id),
  word    TEXT NOT NULL,
  list    TEXT NOT NULL CHECK (list IN ('CEFR-J', 'Octanove', 'NGSL', 'TSL', 'NAWL')),
  value   TEXT NOT NULL,
  CHECK (CASE WHEN list IN ('CEFR-J', 'Octanove')
    THEN value IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')
    ELSE CAST(value AS INTEGER) > 0 END),
  PRIMARY KEY (word_id, list)
) STRICT;

-- 1 回に覚える 10 語までの単元 (scripts/assign-units.mjs が足す)。1 語は 1 つの単元だけに入る。
CREATE TABLE units (
  unit     INTEGER NOT NULL,
  level    TEXT NOT NULL CHECK (level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'none')),
  position INTEGER NOT NULL CHECK (position BETWEEN 1 AND 10),
  word_id  INTEGER NOT NULL UNIQUE REFERENCES words (id),
  word     TEXT NOT NULL,
  PRIMARY KEY (unit, position)
) STRICT;

-- stage は学習指導要領の解説で初めて出てくる学校段階。書かれていないものは none。
CREATE TABLE grammar (
  id          INTEGER PRIMARY KEY CHECK (id > 0),
  category    TEXT NOT NULL CHECK (category <> ''),
  title       TEXT NOT NULL UNIQUE CHECK (title <> ''),
  explanation TEXT NOT NULL CHECK (explanation <> ''),
  structure   TEXT NOT NULL CHECK (structure <> ''),
  stage       TEXT NOT NULL CHECK (stage IN ('elementary', 'junior', 'high', 'none'))
) STRICT;

CREATE TABLE grammar_examples (
  grammar_id INTEGER NOT NULL REFERENCES grammar (id),
  no         INTEGER NOT NULL CHECK (no > 0),
  en         TEXT NOT NULL CHECK (en <> ''),
  ja         TEXT NOT NULL CHECK (ja <> ''),
  PRIMARY KEY (grammar_id, no)
) STRICT;
