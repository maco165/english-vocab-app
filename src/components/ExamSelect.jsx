import { EXAMS } from "../utils/exams";

// 試験・学校・分野の目安から 1 つ選ぶ欄。all は、絞らないときの名前
export default function ExamSelect({ label, all, value, onChange }) {
  return (
    <label className="exam-select">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {[["all", all], ...Object.entries(EXAMS).map(([key, e]) => [key, e.label])].map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
