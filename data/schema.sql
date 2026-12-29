-- data/*.csv を検査するための表。ビルドのたびにメモリの中に作り、終わると消える。
-- 表の名前は CSV のファイル名、列の並びは CSV の見出しと同じにする。

CREATE TABLE words (
  id   INTEGER PRIMARY KEY CHECK (id > 0),
  word TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK (word <> '')
) STRICT;

-- 1 行に 1 つの意味。no は 1 からの連番で、1 が最初に出す意味。
-- how は、中心のイメージ (cores) からその意味への広がり方。「別の語」は、もとが違う語が同じつづりになったもの。
CREATE TABLE senses (
  word_id    INTEGER NOT NULL REFERENCES words (id),
  no         INTEGER NOT NULL CHECK (no BETWEEN 1 AND 5),
  pos        TEXT NOT NULL CHECK (pos IN ('noun', 'verb', 'adjective', 'adverb', 'preposition', 'conjunction')),
  ja         TEXT NOT NULL CHECK (ja <> ''),
  how        TEXT NOT NULL CHECK (how <> '別の語' OR no > 1),
  example    TEXT NOT NULL CHECK (example <> ''),
  example_ja TEXT NOT NULL CHECK (example_ja <> ''),
  PRIMARY KEY (word_id, no)
) STRICT;

-- 中心のイメージ。いくつもの意味を持つ語が、もとにしている 1 つの絵。説明が要らない語 (vacuum 掃除機 / 掃除機をかける) には書かない
CREATE TABLE cores (
  word_id INTEGER PRIMARY KEY REFERENCES words (id),
  word    TEXT NOT NULL,
  core    TEXT NOT NULL CHECK (core <> '')
) STRICT;

-- 意味の仲間。similar 似た意味 / scale 程度の順 / set 同じ場面・同じ種類・全体と部分。
-- title は、仲間がどれも持っている意味。low と high は、scale の両端の言葉。field は src/data/fields.js の分野
CREATE TABLE word_groups (
  id    INTEGER PRIMARY KEY CHECK (id > 0),
  field TEXT NOT NULL CHECK (field <> ''),
  kind  TEXT NOT NULL CHECK (kind IN ('similar', 'scale', 'set')),
  title TEXT NOT NULL CHECK (title <> ''),
  low   TEXT NOT NULL,
  high  TEXT NOT NULL,
  CHECK ((kind = 'scale') = (low <> '') AND (low <> '') = (high <> '')),
  UNIQUE (title, kind)
) STRICT;

-- 仲間の語。note は、その語だけの意味合い (set では、和訳で足りれば空)。
-- sense は、どの意味で仲間に入るか (senses の no)。
CREATE TABLE group_words (
  group_id INTEGER NOT NULL REFERENCES word_groups (id),
  no       INTEGER NOT NULL CHECK (no > 0),
  word_id  INTEGER NOT NULL REFERENCES words (id),
  word     TEXT NOT NULL,
  sense    INTEGER NOT NULL CHECK (sense > 0),
  note     TEXT NOT NULL,
  PRIMARY KEY (group_id, no),
  UNIQUE (group_id, word_id)
) STRICT;
CREATE INDEX group_words_by_word ON group_words (word_id); -- 語から仲間を引く検査に使う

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
  role        INTEGER NOT NULL CHECK (role BETWEEN 1 AND 7), -- 何をするための文法か (src/data/grammarRoles.js)
  title       TEXT NOT NULL UNIQUE CHECK (title <> ''),
  explanation TEXT NOT NULL CHECK (explanation <> ''),
  structure   TEXT NOT NULL CHECK (structure <> ''),
  stage       TEXT NOT NULL CHECK (stage IN ('elementary', 'junior', 'high', 'none'))
) STRICT;

-- also は、並べ替えで正解にする別の語順。無ければ空
CREATE TABLE grammar_examples (
  grammar_id INTEGER NOT NULL REFERENCES grammar (id),
  no         INTEGER NOT NULL CHECK (no > 0),
  en         TEXT NOT NULL CHECK (en <> ''),
  ja         TEXT NOT NULL CHECK (ja <> ''),
  also       TEXT NOT NULL CHECK (also <> en),
  PRIMARY KEY (grammar_id, no)
) STRICT;

-- 語源。path は英語に入るまでの道筋、note は部品を足し合わせたもとの意味。出典は LICENSE-wiktionary.md。
-- 出典に説明の無い語と、説の分かれる語は書かない (無くてよい)。
CREATE TABLE etymology (
  word_id INTEGER PRIMARY KEY REFERENCES words (id),
  word    TEXT NOT NULL,
  path    TEXT NOT NULL CHECK (path IN (
    '古英語', '英語の中で作られた語', '古ノルド語', '古ノルド語 → フランス語', 'フランス語', 'ゲルマン語 → フランス語',
    'ラテン語', 'ラテン語 → フランス語', 'ラテン語 → イタリア語', 'ラテン語 → スペイン語',
    'ギリシャ語', 'ギリシャ語 → ラテン語', 'ギリシャ語 → フランス語', 'ギリシャ語 → ラテン語 → フランス語',
    'ゲルマン語 → ラテン語', 'ギリシャ語 → ラテン語 → イタリア語', 'ラテン語 → ドイツ語',
    'オランダ語', 'ドイツ語', 'イタリア語', 'アラビア語 → フランス語',
    'スペイン語', 'アラビア語', '日本語', '中国語', 'ヒンディー語', 'タミル語', 'トルコ語', 'ハンガリー語', 'ケルト語', 'ロマ語', 'サンスクリット語', 'ナワトル語', 'フィンランド語'
  )),
  note    TEXT NOT NULL CHECK (note <> '')
) STRICT;

-- 語の部品。forms は語の中で見える形 (綴りは後ろの音に合わせて変わる)。
CREATE TABLE parts (
  part    TEXT PRIMARY KEY,
  forms   TEXT NOT NULL CHECK (forms <> ''),
  kind    TEXT NOT NULL CHECK (kind IN ('prefix', 'root', 'suffix')),
  meaning TEXT NOT NULL CHECK (meaning <> '')
) STRICT;

CREATE TABLE word_parts (
  word_id INTEGER NOT NULL REFERENCES etymology (word_id),
  word    TEXT NOT NULL,
  no      INTEGER NOT NULL CHECK (no > 0),
  part    TEXT NOT NULL REFERENCES parts (part),
  PRIMARY KEY (word_id, no),
  UNIQUE (word_id, part)
) STRICT;

-- 語源の図で分ける所の例外 (決まりは scripts/word-split.mjs)。sense は、中に残る語のどの意味を出すか。0 は、分けない。
CREATE TABLE word_splits (
  word_id INTEGER PRIMARY KEY REFERENCES etymology (word_id),
  word    TEXT NOT NULL,
  sense   INTEGER NOT NULL CHECK (sense >= 0)
) STRICT;

-- 発音記号 (アメリカ発音)。pos が空の行は、最初に出す意味の読みで、どの語にも要る。品詞で読みが変わる語 (record など) は、その品詞の行を足す。
CREATE TABLE pronunciations (
  word_id INTEGER NOT NULL REFERENCES words (id),
  word    TEXT NOT NULL,
  pos     TEXT NOT NULL CHECK (pos IN ('', 'noun', 'verb', 'adjective', 'adverb')),
  ipa     TEXT NOT NULL CHECK (ipa GLOB '/?*/' AND ipa NOT GLOB '*[^/ ˈˌ͡ptkbdɡfvθðszʃʒhmnŋlɹwjaeiouæɑɔəɛɪʊʌɝɚ]*'), -- 使う記号をそろえる
  PRIMARY KEY (word_id, pos)
) STRICT;

-- 学ぶ理由ごとに先に出す単語。note は、その分野での意味 (ふだんの意味と違うときだけ)。
CREATE TABLE path_words (
  path    TEXT NOT NULL CHECK (path IN ('tech')),
  word_id INTEGER NOT NULL REFERENCES words (id),
  word    TEXT NOT NULL,
  note    TEXT NOT NULL,
  PRIMARY KEY (path, word_id)
) STRICT;

-- 文法の地図。needs_id は、先に分かっていると楽な文法。
CREATE TABLE grammar_needs (
  grammar_id INTEGER NOT NULL REFERENCES grammar (id),
  needs_id   INTEGER NOT NULL REFERENCES grammar (id) CHECK (needs_id <> grammar_id),
  why        TEXT NOT NULL CHECK (why <> ''),
  PRIMARY KEY (grammar_id, needs_id)
) STRICT;

-- 例文の分解。part ごとに、使っている文法 (自分か、先に要る文法) と役目を書く。つなげると、もとの例文になる。
CREATE TABLE grammar_parts (
  grammar_id INTEGER NOT NULL,
  example_no INTEGER NOT NULL,
  no         INTEGER NOT NULL CHECK (no > 0),
  en         TEXT NOT NULL CHECK (en <> ''),
  uses_id    INTEGER NOT NULL REFERENCES grammar (id),
  note       TEXT NOT NULL CHECK (note <> ''),
  PRIMARY KEY (grammar_id, no),
  FOREIGN KEY (grammar_id, example_no) REFERENCES grammar_examples (grammar_id, no)
) STRICT;

-- 日本語を話す人がつまずきやすい点。1 語に 1 つまで。
CREATE TABLE tips (
  word_id INTEGER PRIMARY KEY REFERENCES words (id),
  word    TEXT NOT NULL,
  kind    TEXT NOT NULL CHECK (kind IN ('カタカナ', '数え方', 'うしろの形', '似た語', '発音', '使い方')),
  text    TEXT NOT NULL CHECK (text <> '')
) STRICT;

-- ここから下は、世界のことば地図 (/world-map/) の表。単語の表とはつながらない。
-- 言語・国・国ごとの言語は scripts/assign-countries.mjs が作る。調査の値と、世界の言語の人数は手で書く。
CREATE TABLE languages (
  id   TEXT PRIMARY KEY CHECK (id <> ''),
  name TEXT NOT NULL UNIQUE CHECK (name <> '')
) STRICT;

-- main は、おもな言語 (地図の色にする。資料が無ければ空)、lon と lat は名札を置く所、rank は名札を出す順。
CREATE TABLE countries (
  id         TEXT PRIMARY KEY CHECK (id GLOB '[A-Z][A-Z]'),
  name       TEXT NOT NULL UNIQUE CHECK (name <> ''),
  population INTEGER NOT NULL CHECK (population >= 0),
  main       TEXT NOT NULL,
  lon        REAL NOT NULL CHECK (lon BETWEEN -180 AND 180),
  lat        REAL NOT NULL CHECK (lat BETWEEN -90 AND 90),
  rank       INTEGER NOT NULL CHECK (rank > 0)
) STRICT;

-- 話す人の割合の推計 (人口に占める %)。0 は、広く話されているか公用語なのに、割合の分からない言語で、名前だけを出す。
-- official は、国全体での公用語か (法律で決めていない、事実上のものも 1)。unused は、英語の推計を使わない理由。
CREATE TABLE country_languages (
  country_id  TEXT NOT NULL REFERENCES countries (id),
  language_id TEXT NOT NULL REFERENCES languages (id),
  percent     REAL NOT NULL CHECK (percent >= 0 AND percent <= 100),
  official    INTEGER NOT NULL CHECK (official IN (0, 1)),
  unused      TEXT NOT NULL CHECK (unused IN ('', 'empty', 'count', 'literacy', 'doubt')),
  CHECK (language_id = 'en' OR unused = ''),
  CHECK (language_id <> 'en' OR percent > 0),
  PRIMARY KEY (country_id, language_id)
) STRICT;

-- 言語ができるかを調べた、国勢調査などの調査。skill は、話せる割合 (speak) か、読み書きのできる割合 (write) か。
-- who は、だれの、何の割合か (画面には「〜。」の形で出る)。
CREATE TABLE language_surveys (
  id    TEXT PRIMARY KEY CHECK (id <> ''),
  name  TEXT NOT NULL CHECK (name <> ''),
  year  TEXT NOT NULL CHECK (year GLOB '20[0-9][0-9]*'),
  skill TEXT NOT NULL CHECK (skill IN ('speak', 'write')),
  who   TEXT NOT NULL CHECK (who <> ''),
  url   TEXT NOT NULL CHECK (url LIKE 'https://%')
) STRICT;

-- 英語の割合の、調査の値。ある国では、country_languages の英語の推計より先に使う。
CREATE TABLE country_english (
  country_id TEXT PRIMARY KEY REFERENCES countries (id),
  country    TEXT NOT NULL, -- 人が読むための写し。countries と食い違えば誤り
  percent    REAL NOT NULL CHECK (percent > 0 AND percent <= 100),
  survey_id  TEXT NOT NULL REFERENCES language_surveys (id),
  note       TEXT NOT NULL
) STRICT;

-- 英語のほかの言語の割合の、調査の値。ある国では、country_languages のほかの言語の推計を、どれも使わない。
CREATE TABLE country_spoken (
  country_id  TEXT NOT NULL REFERENCES countries (id),
  country     TEXT NOT NULL, -- 人が読むための写し。countries と食い違えば誤り
  language_id TEXT NOT NULL REFERENCES languages (id) CHECK (language_id <> 'en'),
  percent     REAL NOT NULL CHECK (percent > 0 AND percent <= 100),
  survey_id   TEXT NOT NULL REFERENCES language_surveys (id),
  PRIMARY KEY (country_id, language_id)
) STRICT;

-- 世界で話す人の数 (100 万人)。native は母語の人、total はあとから習った人も入れた数。
CREATE TABLE world_languages (
  language_id TEXT PRIMARY KEY REFERENCES languages (id),
  native      INTEGER NOT NULL CHECK (native >= 0),
  total       INTEGER NOT NULL CHECK (total > 0 AND total >= native)
) STRICT;
