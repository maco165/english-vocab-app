import { PRACTICES } from "../data/menu";
import { follow } from "../utils/follow";
import { toUrl } from "../utils/route";
import "./PracticeSwitch.css";

// 「練習」の中の切り替え
export default function PracticeSwitch({ page, onOpen }) {
  return (
    <nav className="practice-switch" aria-label="練習の種類">
      {PRACTICES.map(([key, label]) => (
        <a key={key} href={toUrl({ page: key })} aria-current={key === page ? "page" : undefined} onClick={follow(() => onOpen(key))}>
          {label}
        </a>
      ))}
    </nav>
  );
}
