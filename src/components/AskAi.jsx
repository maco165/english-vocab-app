import { aiLinks } from "../utils/askAi";
import { ChatIcon } from "./icons";

// 見た目は story.css (静的なページと共通)
export default function AskAi({ text }) {
  return (
    <div className="ask-ai">
      <span>
        <ChatIcon size={18} />
        AI に聞く
      </span>
      {aiLinks(text).map(([name, url]) => (
        <a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={`${name} に聞く（新しいタブ）`}>
          {name}
        </a>
      ))}
    </div>
  );
}
