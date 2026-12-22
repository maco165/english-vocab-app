import { Component } from "react";

// 画面の読み込みに失敗したときの受け皿。開いたままの間に新しい版が公開されると、
// 古い版のファイルが無くなって読み込めないことがある。ヘッダーは残し、開き直しを促す
export default class LoadError extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="app-loading" role="alert">
        <p>画面を読み込めませんでした。通信の状態を確かめて、もう一度開いてください。記録は残っています。</p>
        <button className="btn-primary" onClick={() => window.location.reload()}>
          開き直す
        </button>
      </div>
    );
  }
}
