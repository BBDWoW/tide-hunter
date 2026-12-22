// 中文原文也是訊息的識別值，存檔和對戰封包可以沿用以前的資料。
const HAN = /\p{Script=Han}/u;
const PLACEHOLDER = /\{(\d+)\}/g;
const PUNCTUATION: Record<string, string> = { '！': '!', '？': '?', '，': ', ', '。': '. ', '：': ': ', '；': '; ', '、': ', ', '（': ' (', '）': ')' };
// 拼接句剩下的中文標點換成英文標點；引號後面補空格。
const singular = (text: string) => text.replace(/(?<![\d.,/+×−-])1 (more )?(turn|time|hit|voyage|battle|companion|day|hour|point|stage|level|stack|attack|pearl|shell)s\b/giu, (_, more = '', word) => `1 ${more}${word}`);
const punctuate = (text: string) => text.replace(/([a-z][.!?])(?=[A-Z][a-z])/gu, '$1 ').replace(/」(?=[A-Za-z0-9+])/gu, '" ').replace(/[「」]/gu, '"').replace(/[！？，。：；、（）]/gu, (c) => PUNCTUATION[c]);
const hanCount = (text: string) => text.match(/\p{Script=Han}/gu)?.length ?? 0;
const squash = (text: string) => text.replace(/\s+/g, ' ').trim();
const escapePattern = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function englishTranslator(table: Record<string, string>) {
  // 查詢時全形空格會變成半形，原文也要用同一種寫法才對得到。
  const messages = Object.fromEntries(Object.entries(table).map(([source, target]) => [squash(source) || source, target]));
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
    if (depth > 5) return input;
    if (!HAN.test(input)) return punctuate(Object.hasOwn(messages, input.trim()) ? input.replace(input.trim(), messages[input.trim()]) : input);
    const known = cache.get(input);
    if (known !== undefined) return known;
    const text = squash(input);
    let result = Object.hasOwn(messages, text) ? messages[text] : undefined;
    let tried = 0;
    if (result === undefined && text.length <= 700) {
      for (const { anchor, re, order, target } of templates) {
        if (!text.includes(anchor)) continue;
        const match = re.exec(text);
        if (!match) continue;
        const filled = target.replace(PLACEHOLDER, (marker, n) => {
          const i = order.indexOf(Number(n));
          return i < 0 ? marker : translate(match[i + 1], depth + 1);
        });
        // 套用後還留著中文，可能是範本切錯地方；繼續找更完整的翻法。
        if (result === undefined || hanCount(filled) < hanCount(result)) result = filled;
        if (!HAN.test(result) || ++tried === 12) break;
      }
    }
    // 「物品」和「物品」、物品 ×3：逐一翻譯後再接起來。
    if (result === undefined && /^「[^「」]+」(?:[、和]「[^「」]+」)*$/u.test(text)) {
      result = [...text.matchAll(/「([^「」]+)」/gu)].map((m) => translate(m[1], depth + 1).replace(/[.!]$/, '')).join(', ').replace(/, ([^,]*)$/, ' and $1');
    }
    const counted = result === undefined ? /^(.+?) ?×(\d+)$/u.exec(text) : null;
    if (counted && HAN.test(counted[1])) result = `${translate(counted[1], depth + 1)} ×${counted[2]}`;
    if (result === undefined || HAN.test(result)) {
      // 遊戲清單與舊版紀錄會把獨立片段用這些符號串接起來。先切清單，再切句子，最後才切句內。
      const breaks = [/([\n・·])/u, /([。！？；])/u, /([：、])/u].find((b) => b.test(input.trim().replace(/[。！？]$/u, ''))) ?? /([。！？])/u;
      const parts = input.trim().split(breaks);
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
        if (translated.some((p, i) => !(i % 2) && p !== parts[i].trim())) {
          const joined = translated.join('').trim();
          if (result === undefined || hanCount(joined) < hanCount(result)) result = joined;
        }
      }
    }
    let out = result === undefined ? input : input.match(/^\s*/u)![0] + result + input.match(/\s*$/u)![0];
    if (depth === 0 && !HAN.test(out)) out = singular(punctuate(out));
    if (depth === 0) {
      if (cache.size >= 900) cache.clear();
      cache.set(input, out);
    }
    return out;
  }

  return translate;
}
