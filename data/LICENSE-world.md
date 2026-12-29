# 世界のことば地図の出典とライセンス

`languages.csv`・`countries.csv`・`country_languages.csv` と `public/maps/world.json` は、次の公開データから `scripts/assign-countries.mjs` が作ります。

| 使った所 | 出典 | 利用条件 |
|---|---|---|
| 国と言語の名前、人口、国ごとの言語の割合の推計、公用語の印 | [Unicode CLDR](https://github.com/unicode-org/cldr) 49.1（`territoryInfo.json`・`country_language_population.tsv`・日本語の名前） | Unicode License v3（下に全文） |
| 国の形 | [Natural Earth](https://www.naturalearthdata.com/) 5.1.2 の `ne_10m_admin_0_countries_jpn`（日本の立場で国境を引いた版） | パブリックドメイン |

推計と印を直すのに使った資料です。どれも、数字と区分だけを写しています。

| 直した所 | 出典 |
|---|---|
| スペイン語の割合（18 の国と地域） | [セルバンテス協会の年鑑 2026 年版](https://cvc.cervantes.es/lengua/anuario/anuario_26/moreno-alvarez/cuadros.htm)のクアドロ 1。ネイティブと同じように話せる人の割合 |
| ブルンジとカメルーンのフランス語の割合 | フランス語圏の人口の[報告書](https://www.odsef.fss.ulaval.ca/sites/odsef.fss.ulaval.ca/files/uploads/odsef-lfdm-2022.pdf)（ODSEF、2022 年）。10 歳以上で、フランス語の読み書きができる人の割合 |
| アンゴラ・エクアドル・スリランカ・パキスタン・モザンビーク・モルドバの言語の割合 | World Factbook（米国 CIA、パブリックドメイン）の[写し](https://github.com/factbook/factbook.json)に載った、国勢調査などの値 |
| 公用語の印 | World Factbook と、[ウィキペディアの一覧](https://en.wikipedia.org/wiki/List_of_official_languages_by_country_and_territory) |

手で書く表も、数字だけを写しています。

| 表 | 出典 |
|---|---|
| `country_english.csv`・`country_spoken.csv` | `language_surveys.csv` に書いた調査。数字は、原文か、それを集計した報告書を開いて 1 つずつ確かめた |
| `world_languages.csv` | [ウィキペディアの一覧](https://en.wikipedia.org/wiki/List_of_languages_by_total_number_of_speakers)に載っている、Ethnologue 2026 の人数 |

## 変えた点

- 方言や、呼び名が違うだけのものを 1 つの言語にまとめた（エジプト方言などをアラビア語に、など）
- 1 つの国に出す言語は、割合の大きい順に 6 つと英語まで。1% に満たない言語と、日本語の呼び名を決められなかった言語は省いた
- ほかの資料と大きく食い違う値は、外すか、上の資料の値に置きかえた（`assign-countries.mjs` の `FIX` と `SPANISH`）。代わりの値も無い言語は、割合を 0 と書き、名前だけを出す（`UNKNOWN`）
- 公用語の印は、国全体での公用語（法律で決めていない、事実上のものも入る）にそろえた（`OFFICIAL`）
- 調査の値は、そのまま写したものと、報告書の人数や割合から計算したものがある。計算したものは、`country_english.csv` の `note` に書いた。日本の値は、論文の図 1 の人数（1,537 人のうち 206 人）から計算した。イギリスの値は、イングランドとウェールズ（2021 年、表 TS029）・スコットランド（2022 年、表 UV210）・北アイルランド（2021 年、表 MS-B14）の国勢調査の人数を足した
- 英語の推計のうち、根拠の弱いものには `unused` に理由を書き、画面に出さない（決まりは [設計書](../docs/design.md#世界のことば地図)）
- 日本語の名前の無い言語の一部に、名前を付けた。国の名前の一部は、よく使う短い形にした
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
