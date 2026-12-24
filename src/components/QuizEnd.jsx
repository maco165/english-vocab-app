import { useState } from "react";
import Question from "./Question";
import { RefreshIcon } from "./icons";
// 結果画面は Astryx の部品で描く。テーマと CSS の読み込みは AstryxScope が受け持つ。
import AstryxScope from "./AstryxScope";
import { Stack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Card } from "@astryxdesign/core/Card";
import { Heading, Text } from "@astryxdesign/core/Text";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Button } from "@astryxdesign/core/Button";
import { List, ListItem } from "@astryxdesign/core/List";
import { Banner } from "@astryxdesign/core/Banner";
import "./Quiz.css";
import "./Review.css";

function Stat({ value, label }) {
  return (
    <Card>
      <Stack gap={1}>
        <Text type="display-2">{value}</Text>
        <Text type="supporting">{label}</Text>
      </Stack>
    </Card>
  );
}

const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

// onRetry は自由練習だけにある (今日の分は、同じ量をもう一度は出さない)
export default function QuizEnd({ total, correct, mistakes, free, onRetry, onBack, backLabel = "ホームへ" }) {
  const [reviewMode, setReviewMode] = useState(false);
  const [remaining, setRemaining] = useState(mistakes);
  const [current, setCurrent] = useState(null); // 出題中の { word, n }。n は問題ごとに変える

  const incorrect = total - correct;
  const rate = total > 0 ? Math.round((correct / total) * 100) : 0;

  const startReview = () => {
    setReviewMode(true);
    setRemaining(mistakes);
    setCurrent({ word: pickOne(mistakes), n: 0 });
  };

  // 正解した語は handleAnswer が remaining から外している。全部外れたら復習完了を出す
  // (current を null にし、reviewMode は true のまま)。間違えた語は残し、次は別の語を優先して出す。
  const handleAnswer = (isCorrect) => {
    if (isCorrect) setRemaining((prev) => prev.filter((w) => w.id !== current.word.id));
  };
  const handleNext = () => {
    if (remaining.length === 0) {
      setCurrent(null);
      return;
    }
    const others = remaining.filter((w) => w.id !== current.word.id);
    setCurrent({ word: pickOne(others.length > 0 ? others : remaining), n: current.n + 1 });
  };

  // 復習モード中
  if (reviewMode && current) {
    return (
      <div className="quiz">
        <div className="review-banner">
          <div className="review-banner-main">
            <span className="review-banner-icon">
              <RefreshIcon size={18} />
            </span>
            <div className="review-banner-text">
              <p className="review-banner-title">間違えた問題を復習中</p>
            </div>
          </div>
          <span className="review-remaining">残り {remaining.length} 語</span>
        </div>
        <Question key={current.n} word={current.word} free={free} onAnswer={handleAnswer} onNext={handleNext} />
      </div>
    );
  }

  // 復習完了メッセージ
  if (reviewMode) {
    return (
      <AstryxScope>
        <Stack gap={4}>
          <Banner
            status="success"
            title="復習完了！"
            description="間違えた問題をすべて正解しました"
          />
          <Stack direction="horizontal" gap={2} wrap="wrap">
            {onRetry && <Button variant="primary" label="もう一度挑戦" onClick={onRetry} />}
            <Button variant="ghost" label={backLabel} onClick={onBack} />
          </Stack>
        </Stack>
      </AstryxScope>
    );
  }

  // 結果画面
  const hasMistakes = mistakes.length > 0;
  return (
    <AstryxScope>
      <Stack gap={6}>
        <Heading level={1}>クイズ終了！</Heading>
        <Grid columns={{ minWidth: 140, max: 2 }} gap={3}>
          <Stat value={correct} label="正解" />
          <Stat value={incorrect} label="不正解" />
        </Grid>
        <ProgressBar
          label="正解率"
          value={rate}
          hasValueLabel
          variant={rate >= 80 ? "success" : "accent"}
        />
        <Stack direction="horizontal" gap={2} wrap="wrap">
          {hasMistakes && (
            <Button
              variant="primary"
              label={`間違えた問題を復習 (${mistakes.length}問)`}
              onClick={startReview}
            />
          )}
          {onRetry && (
            <Button
              variant={hasMistakes ? "secondary" : "primary"}
              label="もう一度挑戦"
              onClick={onRetry}
            />
          )}
          <Button variant="ghost" label={backLabel} onClick={onBack} />
        </Stack>
        {hasMistakes && (
          <List header={`間違えた単語 (${mistakes.length}問)`} hasDividers>
            {mistakes.map((w) => (
              <ListItem
                key={w.id}
                label={w.english}
                description={
                  <Stack gap={0.5}>
                    <Text>{w.japanese}</Text>
                    <Text type="supporting">{w.example}</Text>
                    {w.exampleJa && <Text type="supporting">{w.exampleJa}</Text>}
                  </Stack>
                }
              />
            ))}
          </List>
        )}
      </Stack>
    </AstryxScope>
  );
}
