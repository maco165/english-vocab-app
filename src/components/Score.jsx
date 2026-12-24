import "./Score.css";

// 正解と不正解の数と割合。進み具合と、クイズの結果で使う
export default function Score({ correct, total }) {
  const rate = Math.round((correct / total) * 100);
  return (
    <div className="score">
      <dl>
        <div className="is-ok">
          <dt>正解</dt>
          <dd>{correct.toLocaleString()}</dd>
        </div>
        <div className="is-ng">
          <dt>不正解</dt>
          <dd>{(total - correct).toLocaleString()}</dd>
        </div>
        <div>
          <dt>正解率</dt>
          <dd>
            {rate}
            <small>%</small>
          </dd>
        </div>
      </dl>
      <i>
        <i style={{ width: `${rate}%` }} />
      </i>
    </div>
  );
}
