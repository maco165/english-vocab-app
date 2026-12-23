// 横から見た口の図 (左が唇、右がのど)。音ごとに、舌・唇・あごの位置だけを変える。
// 静的なページ /pronunciation/ と、アプリの聞き分けの画面で使う
const HEAD = "M30 -9C27 12 15 22 11 32C10 39 22 40 31 43L50 54L67 54C72 56 74 54 77 48C90 30 130 28 151 50C163 63 166 82 160 99C158 104 152 103 152 97C152 91 154 86 158 84L190 50L190 -9Z";
const JAW = "M50 112L67 114C92 126 130 126 150 128L150 200L66 200C36 190 20 162 27 136C29 126 33 113 42 112Z";
const UPPER_LIP = "M31 42C19 50 19 68 33 71C44 73 51 66 50 54Z";
const LOWER_LIP = "M50 114C52 98 45 88 34 88C21 88 19 104 31 116Z";
const UPPER_TOOTH = "M51 53L66 53L61 79Q58 83 55 79Z";
const LOWER_TOOTH = "M51 115L66 115L62 91Q59 87 56 91Z";

// tongue: 舌の形、jaw: あごを下げる量、upper・lower: 唇を動かす量 [横, 縦]、touch: 触れる所、air: 息の通り道
const SHAPES = {
  L: { tongue: "M172 200C174 124 160 102 134 98C112 94 97 86 86 64C82 55 70 55 69 63C69 80 78 104 94 118C112 132 118 150 118 200Z", touch: [73, 58] },
  R: { tongue: "M172 200C174 118 158 88 130 86C112 85 102 80 92 74C84 70 77 77 81 85C84 96 86 108 96 118C112 132 118 150 118 200Z", upper: [-4, 1], lower: [-4, -3], air: "M160 112C150 74 110 66 84 66C60 72 40 80 4 80" },
  B: { tongue: "M172 200C174 126 160 106 130 102C106 98 86 102 72 110C66 114 72 122 80 124C100 132 118 150 118 200Z", jaw: -8, upper: [0, 5], lower: [0, -4], touch: [34, 78] },
  V: { tongue: "M172 200C174 126 160 106 130 102C106 98 86 102 72 110C66 114 72 122 80 124C100 132 118 150 118 200Z", jaw: -4, lower: [15, -3], touch: [56, 81], air: "M162 112C150 80 110 74 74 80L60 88C44 96 28 84 4 82" },
  S: { tongue: "M172 200C174 122 160 98 132 92C112 86 96 76 84 68C76 64 72 72 72 80C72 96 82 110 94 118C112 132 118 150 118 200Z", jaw: 0, air: "M160 112C150 72 108 57 84 59C68 62 74 84 56 85L4 85" },
  TH: { tongue: "M172 200C174 122 160 98 132 94C108 90 86 88 60 82C49 80 46 91 56 94C74 98 84 110 94 118C112 132 118 150 118 200Z", jaw: 4, touch: [58, 82], air: "M160 112C150 78 108 70 78 74C64 78 56 80 40 78L4 78" },
  H: { tongue: "M172 200C174 132 160 114 130 110C106 106 88 110 74 118C68 122 74 130 82 131C100 138 118 156 118 200Z", jaw: 9, air: "M166 128C160 86 118 76 78 84L4 84" },
  hat: { tongue: "M172 200C174 146 158 126 132 120C108 112 86 114 74 124C68 130 74 138 84 140C102 146 118 164 118 200Z", jaw: 18, open: true },
  hut: { tongue: "M172 200C174 124 162 106 140 104C118 102 96 110 82 118C75 122 80 129 88 130C102 136 118 154 118 200Z", jaw: 4, open: true },
};
SHAPES.F = SHAPES.V;

export const MOUTH_BOX = "2 0 176 176";

// 描く順に { kind, d, x, y } を返す。kind は見た目のクラス
export function mouth(key) {
  const { tongue, jaw = 0, upper = [0, 0], lower = [0, 0], touch, air, open } = SHAPES[key];
  const part = (kind, d, x = 0, y = 0) => ({ kind, d, x, y });
  return [
    part("skin", JAW, 0, jaw),
    part("tongue", tongue),
    part("skin", HEAD),
    part("tooth", UPPER_TOOTH),
    part("tooth", LOWER_TOOTH, 0, jaw),
    part("lip", UPPER_LIP, ...upper),
    part("lip", LOWER_LIP, lower[0], lower[1] + jaw),
    air && part("air", air),
    air && part("head", "M14 -7L2 0L14 7", 2, Number(air.split(" ").at(-1))),
    open && part("gap", `M6 73H22M14 73V${88 + jaw}M6 ${88 + jaw}H22`),
    touch && part("touch", "M-8 0a8 8 0 1 0 16 0a8 8 0 1 0 -16 0", ...touch),
  ].filter(Boolean);
}
