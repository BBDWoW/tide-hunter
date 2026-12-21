import { t } from "../i18n/language";
import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

type Props = JSX.ButtonHTMLAttributes<HTMLButtonElement> & { inspect: () => void };

/** 長按只查看。瀏覽器在放開後仍可能送出 click，要與下一次短按區分。 */
export function InspectButton({ inspect, disabled, onClick, ...props }: Props) {
  const press = useRef<{ id: number; x: number; y: number; timer: number }>();
  const skipClick = useRef(false);
  function stop() {
    window.clearTimeout(press.current?.timer);
    press.current = undefined;
  }
  useEffect(() => stop, []);
  return <button {...props} data-inspectable="" data-preview-only={disabled || undefined} aria-description={disabled ? t("僅查看說明") : undefined}
    onKeyDown={() => { skipClick.current = false; }}
    onContextMenu={e => e.preventDefault()}
    onPointerDown={e => {
      if (!e.isPrimary || e.button !== 0) return;
      stop();
      skipClick.current = false;
      press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, timer: window.setTimeout(() => {
        skipClick.current = true;
        inspect();
      }, 420) };
    }}
    onPointerMove={e => {
      const p = press.current;
      if (p && p.id === e.pointerId && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 12) {
        skipClick.current = true;
        stop();
      }
    }}
    onPointerLeave={stop} onPointerUp={stop} onPointerCancel={stop}
    onClick={e => {
      if (skipClick.current) { e.preventDefault(); return; }
      if (disabled) inspect();
      else onClick?.(e);
    }}
  />;
}
