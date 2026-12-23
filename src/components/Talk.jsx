import { useState } from "react";
import conversations from "../data/conversations.json";
import grammar from "../data/grammar";
import { MAP_STAGES, shortTitle } from "../data/grammarRoles";
import { conversationPrompt } from "../utils/askAi";
import { addTalked, getPractice } from "../utils/practice";
import AskAi from "./AskAi";
import PracticeSwitch from "./PracticeSwitch";
import Reader, { BackButton } from "./Reader";
import Say from "./Say";
import { CheckIcon } from "./icons";

const byId = new Map(grammar.map((g) => [g.id, g]));

// 会話の練習。文法の地図の順に並ぶ。読む → 聞く → 問題 → AI と役を分けて話す
export default function Talk({ initialId = null, onGrammar, onOpen }) {
  const [current, setCurrent] = useState(() => conversations.find((c) => c.grammar === initialId) ?? null);
  const [talked, setTalked] = useState(() => getPractice().talked);
  const open = (c) => {
    setCurrent(c);
    window.scrollTo(0, 0);
  };

  if (current) {
    const g = byId.get(current.grammar);
    const next = conversations[conversations.indexOf(current) + 1];
    const { role } = current;
    return (
      <div className="reading">
        <BackButton onClick={() => open(null)}>会話の一覧へ</BackButton>
        <Reader
          key={current.grammar}
          title={current.title}
          kind={`${current.place}（使う文法: ${shortTitle(g)}）`}
          lines={current.lines.map((l) => ({ ...l, grammar: null }))}
          questions={current.questions}
          translate={current.translate}
          onEnd={() => {}}
        >
          {() => (
            <section className="talk-ai">
              <h2>AI と、役を分けて話す</h2>
              <dl>
                <dt>あなた</dt>
                <dd>{role.you}</dd>
                <dt>AI</dt>
                <dd>{role.ai}</dd>
                <dt>やること</dt>
                <dd>{role.goal}</dd>
                <dt>最初の一言</dt>
                <dd>
                  <b lang="en">{role.starter}</b> <Say text={role.starter} />
                </dd>
              </dl>
              <AskAi text={conversationPrompt(current, g)} />
              <p>
                役と進め方が入った状態で開きます。声で話したいときは、送ったあとに、そのアプリの音声の機能に切り替えてください。AI の直し方は間違うこともあります。
              </p>
              <button
                className="btn-secondary"
                disabled={talked.includes(current.grammar)}
                onClick={() => {
                  addTalked(current.grammar);
                  setTalked(getPractice().talked);
                }}
              >
                {talked.includes(current.grammar) ? "話した" : "話してみた"}
              </button>
              <div className="talk-next">
                <button className="btn-secondary" onClick={() => onGrammar(current.grammar)}>
                  「{shortTitle(g)}」を並べて確かめる
                </button>
                {next && (
                  <button className="btn-primary" onClick={() => open(next)}>
                    次の会話へ
                  </button>
                )}
              </div>
            </section>
          )}
        </Reader>
      </div>
    );
  }
  return (
    <>
      <PracticeSwitch page="talk" onOpen={onOpen} />
      <div className="reading">
        <h1>会話の練習</h1>
        <p>文法を 1 つずつ使う、短い会話です。読んで聞いたら、同じ文法を使って AI と話してみましょう。</p>
        <p className="reading-count">
          {talked.length} / {conversations.length} 話した
        </p>
        {MAP_STAGES.map(([stage, label]) => (
          <section key={stage}>
            <h2>{label}</h2>
            <ol className="reading-list">
              {conversations
                .filter((c) => byId.get(c.grammar).stage === stage)
                .map((c) => (
                  <li key={c.grammar}>
                    <button onClick={() => open(c)}>
                      <b>{c.title}</b>
                      <small>{shortTitle(byId.get(c.grammar))}</small>
                      {talked.includes(c.grammar) && (
                        <em>
                          <CheckIcon size={16} /> 話した
                        </em>
                      )}
                    </button>
                  </li>
                ))}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}
