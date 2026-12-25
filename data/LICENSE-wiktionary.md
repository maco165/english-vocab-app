# 語源と発音記号の出典とライセンス

`etymology.csv`・`parts.csv`・`word_parts.csv`・`pronunciations.csv` は、[Wiktionary 英語版](https://en.wiktionary.org/)の各語の Etymology と Pronunciation の節（2026-12-22・23 取得）をもとに作った二次的著作物です。
この 4 つのファイルは [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.ja) で配布します。原文の著者は、各語のページの履歴（例: https://en.wiktionary.org/wiki/transport?action=history ）にあります。

`links.csv` の「同じ仲間」（family）のうち id が 1002 以上の語を含む組も、同じ節の語構成（accurate + -ly など）から選びました。

変えた点:

- 英語に入るまでの道筋を、大きな言語の名前にまとめた。中英語は省き、古フランス語・中期フランス語・アングロノルマン語は「フランス語」、古典から近代までのラテン語は「ラテン語」、フランク語など英語以外のゲルマン語派の古い言葉は「ゲルマン語」とした
- もとの意味を日本語に訳して短くし、共通する部品に分けた
- 発音を採れなかった語は、もとの語と語尾の発音（politically は political + -ly）や、語ごとの発音（ice cream は ice + cream）をつなげて作った。どちらもできない語（chance・omelet など）は、1 つずつ書いた。強く読む所は、[CMU Pronouncing Dictionary](http://www.speech.cs.cmu.edu/cgi-bin/cmudict) に載っている語なら、それと照らして確かめた
- 発音記号は、最初に出す意味の読みを 1 つ採った（アメリカ発音があればそれ）。品詞で読みが変わる語は、その品詞の読みも足した
- 発音記号の書き方をそろえた。音節の区切り・のばす印・あってもなくてもよい音のかっこ・細かい記号を省き、イギリス式の書き方はアメリカ式に直した
- 先に載っている読みが、方言や古い読みや別の品詞の読みのときは、アメリカでふつうの読みに替えた（breakfast・record など）
- 英語の中で「A + B」と組み立てられた語は「英語の中で作られた語」とし、A と B のもとの言語は書いていない
- 間に短く入る言語（フランス語へ渡す前のイタリア語など）は省いた

出典に説明が無い語と、説が大きく分かれている語には、語源を付けていません。
