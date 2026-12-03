// 舊版會把登入帳號（最多前 12 字元）填成公開暱稱。
export function isAccountNickname(nickname: string, account: string): boolean {
  const fold = (value: string) => value.trim().normalize('NFKC').toUpperCase().normalize('NFKC');
  const name = fold(nickname), owner = fold(account);
  return !!name && (name === owner || name === fold(account.slice(0, 12)) ||
    (nickname.length === 12 && owner.startsWith(name)));
}

export function anonymousNickname(account = ''): string {
  return isAccountNickname('無名的獵手', account) ? '匿名漁夫' : '無名的獵手';
}
