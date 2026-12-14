// 中文原文也是訊息的識別值，存檔和對戰封包可以沿用以前的資料。
const HAN = /\p{Script=Han}/u;
const PLACEHOLDER = /\{(\d+)\}/g;
const squash = (text: string) => text.replace(/\s+/g, ' ').trim();
const escapePattern = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function englishTranslator(messages: Record<string, string>) {
  const templates = Object.entries(messages).flatMap(([source, target]) => {
    const segments = source.split(PLACEHOLDER);
    if (segments.length === 1) return [];
    const literals = segments.filter((_, i) => i % 2 === 0);
    const anchor = [...literals].sort((a, b) => b.length - a.length)[0];
    if (!HAN.test(literals.join('')) || anchor.trim().length === 0) return [];
    const re = new RegExp('^' + segments.map((s, i) => i % 2 ? '(.*?)' : escapePattern(s)).join('') + '$', 'u');
    return [{ re, anchor, order: segments.filter((_, i) => i % 2).map(Number), target, weight: literals.join('').length }];
  }).sort((a, b) => b.weight - a.weight || a.order.length - b.order.length);
  const cache = new Map<string, string>();

  function translate(input: string, depth = 0): string {
    if (depth > 4) return input;
    if (!HAN.test(input)) return Object.hasOwn(messages, input.trim()) ? input.replace(input.trim(), messages[input.trim()]) : input;
    const known = cache.get(input);
    if (known !== undefined) return known;
    const text = squash(input);
    let result = Object.hasOwn(messages, text) ? messages[text] : undefined;
    if (result === undefined && text.length <= 700) {
      for (const { anchor, re, order, target } of templates) {
        if (!text.includes(anchor)) continue;
        const match = re.exec(text);
        if (!match) continue;
        result = target.replace(PLACEHOLDER, (marker, n) => {
          const i = order.indexOf(Number(n));
          return i < 0 ? marker : translate(match[i + 1], depth + 1);
        });
        break;
      }
    }
    if (result === undefined) {
      // 遊戲清單與舊版紀錄會把獨立片段用這些符號串接起來。
      const parts = input.trim().split(/([\n・·、：]|。|！|？|；)/u);
      if (parts.length > 1) {
        const separators: Record<string, string> = { '。': '. ', '！': '! ', '？': '? ', '；': '. ', '・': ' · ', '·': ' · ', '、': ', ', '：': ': ', '\n': '\n' };
        const translated = parts.map((p, i) => i % 2 ? separators[p] : translate(p.trim(), depth + 1));
        // 句子本身帶著句號收錄時（「…。」），連同句號一起查。
        for (let i = 0; i < parts.length - 1; i += 2) {
          const whole = parts[i].trim() + parts[i + 1];
          if (/[。！？]/u.test(parts[i + 1]) && translated[i] === parts[i].trim() && Object.hasOwn(messages, whole)) {
            translated[i] = messages[whole];
            translated[i + 1] = ' ';
          }
        }
        if (translated.some((p, i) => !(i % 2) && p !== parts[i].trim())) result = translated.join('').trim();
      }
    }
    const out = result === undefined ? input : input.match(/^\s*/u)![0] + result + input.match(/\s*$/u)![0];
    if (depth === 0) {
      if (cache.size >= 900) cache.clear();
      cache.set(input, out);
    }
    return out;
  }

  return translate;
}
