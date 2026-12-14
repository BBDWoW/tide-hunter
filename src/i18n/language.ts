import { Fragment, options, type ComponentChildren, type VNode } from 'preact';
import { englishTranslator } from './translate';

export type Language = 'zh-Hant' | 'en';
const STORE = 'tidehunter.language';

export let language: Language = (() => {
  const requested = new URLSearchParams(location.search).get('lang');
  if (requested === 'en' || requested === 'zh-Hant') return requested;
  try { return localStorage.getItem(STORE) === 'en' ? 'en' : 'zh-Hant'; }
  catch { return 'zh-Hant'; }
})();

export function changeLanguage(next: Language) {
  if (next === language) return;
  localStorage.setItem(STORE, next);
  const url = new URL(location.href);
  url.searchParams.delete('lang');
  history.replaceState(history.state, '', url);
  location.reload();
}

let translate = (input: string) => input;
export const t = (input: string) => translate(input);

export function displayPlayerName(name: string) {
  return name === '無名的獵手' || name === '匿名漁夫' || name === '漁夫' ? t(name) : name;
}

function localizeChildren(children: ComponentChildren): ComponentChildren {
  if (typeof children === 'string') return t(children);
  if (!Array.isArray(children)) return children;
  const out: ComponentChildren[] = [];
  const translated = new Set<number>();
  let run: (string | number)[] = [];
  const flush = () => {
    if (run.length === 0) return;
    const source = run.join('');
    const localized = t(source);
    if (localized !== source) { translated.add(out.length); out.push(localized); }
    else out.push(...run.map((part) => typeof part === 'string' ? t(part) : part));
    run = [];
  };
  for (const child of children) {
    if (typeof child === 'string' || typeof child === 'number') run.push(child);
    else if (child != null && typeof child !== 'boolean') { flush(); out.push(localizeChildren(child)); }
  }
  flush();
  // 中文段落夾著 <b> 不需要空格，英文要補上，不然會黏成「aStyle」。
  const isNode = (x: unknown) => x != null && typeof x === 'object';
  for (const i of translated) {
    let text = out[i] as string;
    if (isNode(out[i + 1]) && /[\p{L}\p{N}.,:;!?)]$/u.test(text)) text += ' ';
    if (isNode(out[i - 1]) && /^[\p{L}\p{N}(◆★]/u.test(text)) text = ' ' + text;
    out[i] = text;
  }
  return out;
}

export async function prepareLanguage() {
  if (language !== 'en') return;
  try {
    const { default: messages } = await import('./en.json');
    translate = englishTranslator(messages);
  } catch (error) {
    console.error('English translations failed to load', error);
    language = 'zh-Hant';
    return;
  }
  const previousHook = options.vnode;
  options.vnode = (node: VNode) => {
    // 在畫面輸出才翻譯，讓中文系統訊息和舊進度可用同一套存檔與連線協議。
    if (typeof node.type === 'string' || node.type === Fragment) {
      const props = node.props as Record<string, unknown>;
      if (props['data-l10n'] !== 'off') {
        if (props.children != null) props.children = localizeChildren(props.children as ComponentChildren);
        for (const key of ['aria-label', 'aria-description', 'alt', 'title', 'placeholder']) {
          if (typeof props[key] === 'string') props[key] = t(props[key]);
        }
      }
    }
    previousHook?.(node);
  };
}
