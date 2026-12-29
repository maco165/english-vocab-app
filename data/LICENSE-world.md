# 世界のことば地図の出典とライセンス

`languages.csv`・`countries.csv`・`country_languages.csv` と `public/maps/world.json` は、次の公開データから `scripts/assign-countries.mjs` が作ります。

| 使った所 | 出典 | 利用条件 |
|---|---|---|
| 国と言語の名前、人口、国ごとの言語の割合の推計 | [Unicode CLDR](https://github.com/unicode-org/cldr) 49.1（`territoryInfo.json`・`country_language_population.tsv`・日本語の名前） | Unicode License v3（下に全文） |
| 国の形 | [Natural Earth](https://www.naturalearthdata.com/) 5.1.2 の `ne_10m_admin_0_countries_jpn`（日本の立場で国境を引いた版） | パブリックドメイン |

手で書く表は、数字だけを写しています。

| 表 | 出典 |
|---|---|
| `country_english.csv` | `english_surveys.csv` に書いた調査の報告書。数字は、原文を開いて 1 つずつ確かめた |
| `world_languages.csv` | [ウィキペディアの一覧](https://en.wikipedia.org/wiki/List_of_languages_by_total_number_of_speakers)に載っている、Ethnologue 2026 の人数 |

## 変えた点

- 方言や、呼び名が違うだけのものを 1 つの言語にまとめた（エジプト方言などをアラビア語に、など）
- 1 つの国に出す言語は、割合の大きい順に 6 つと英語まで。1% に満たない言語は省いた
- ほかの資料と大きく食い違う値は、外すか、国勢調査などの値に置きかえた（`assign-countries.mjs` の `FIX`）
- 英語の推計のうち、根拠の弱いものには `unused` に理由を書き、画面に出さない（決まりは [設計書](../docs/design.md#世界のことば地図)）
- 日本語の名前の無い言語は、名前を付けた。国の名前の一部は、よく使う短い形にした
- 国の形は、線の点を減らし、400 km² より小さい島を省いた

## Unicode License v3

```
UNICODE LICENSE V3

COPYRIGHT AND PERMISSION NOTICE

Copyright © 2015-2024 Unicode, Inc.

NOTICE TO USER: Carefully read the following legal agreement. BY
DOWNLOADING, INSTALLING, COPYING OR OTHERWISE USING DATA FILES, AND/OR
SOFTWARE, YOU UNEQUIVOCALLY ACCEPT, AND AGREE TO BE BOUND BY, ALL OF THE
TERMS AND CONDITIONS OF THIS AGREEMENT. IF YOU DO NOT AGREE, DO NOT
DOWNLOAD, INSTALL, COPY, DISTRIBUTE OR USE THE DATA FILES OR SOFTWARE.

Permission is hereby granted, free of charge, to any person obtaining a
copy of data files and any associated documentation (the "Data Files") or
software and any associated documentation (the "Software") to deal in the
Data Files or Software without restriction, including without limitation
the rights to use, copy, modify, merge, publish, distribute, and/or sell
copies of the Data Files or Software, and to permit persons to whom the
Data Files or Software are furnished to do so, provided that either (a)
this copyright and permission notice appear with all copies of the Data
Files or Software, or (b) this copyright and permission notice appear in
associated Documentation.

THE DATA FILES AND SOFTWARE ARE PROVIDED "AS IS", WITHOUT WARRANTY OF ANY
KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF
THIRD PARTY RIGHTS.

IN NO EVENT SHALL THE COPYRIGHT HOLDER OR HOLDERS INCLUDED IN THIS NOTICE
BE LIABLE FOR ANY CLAIM, OR ANY SPECIAL INDIRECT OR CONSEQUENTIAL DAMAGES,
OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS,
WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION,
ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THE DATA
FILES OR SOFTWARE.

Except as contained in this notice, the name of a copyright holder shall
not be used in advertising or otherwise to promote the sale, use or other
dealings in these Data Files or Software without prior written
authorization of the copyright holder.

SPDX-License-Identifier: Unicode-3.0
```
