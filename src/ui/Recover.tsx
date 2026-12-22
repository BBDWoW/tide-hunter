// 補救畫面：畫面出錯或程式載不到時，給玩家「重試」和「回主選單」，不會整頁空白或卡住
import { Component, type ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { MenuItem } from './Screens';
import { Win } from './layout';

let restart = () => location.reload();
/** 整個遊戲重新從主選單開始（進度在存檔裡，不會不見） */
export const backHome = () => restart();

export function RecoverPanel({ title, children, onRetry }: { title: string; children: ComponentChildren; onRetry: () => Promise<unknown> | void }) {
  const [busy, setBusy] = useState(false);
  return (
    <main class="app recover">
      <Win>
        <h2>{title}</h2>
        <p role="alert">{children}</p>
        <div class="confirm-btns">
          <MenuItem hot disabled={busy} onClick={() => { setBusy(true); void Promise.resolve(onRetry()).finally(() => setBusy(false)); }}>{busy ? '重試中……' : '重試'}</MenuItem>
          <MenuItem onClick={backHome}>回主選單</MenuItem>
        </div>
      </Win>
    </main>
  );
}

export class CrashGuard extends Component<{ children: ComponentChildren }, { broken: boolean; round: number }> {
  state = { broken: false, round: 0 };
  componentDidMount() { restart = () => this.setState((s) => ({ broken: false, round: s.round + 1 })); }
  componentDidCatch(error: unknown) { console.error(error); this.setState({ broken: true }); }
  render() {
    if (this.state.broken) return <RecoverPanel title="畫面出了點問題" onRetry={() => location.reload()}>進度已經存好了。請重試，或先回主選單。</RecoverPanel>;
    return <div key={this.state.round} style={{ display: 'contents' }}>{this.props.children}</div>;
  }
}
