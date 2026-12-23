#!/usr/bin/env bash
# 部署前的自動檢查：型別、戰鬥、大招、最終決戰、存檔結算、每日挑戰、霸主不外流、遭遇、英文翻譯。任何一項失敗就停止。
# 用法：npm test
set -e
cd "$(dirname "$0")/.."
npx tsc --noEmit
for t in fuzzdom bounty ghost size adventure sea-partners passive-rules shared-passives strategy poison chill glitch blind you yan ya huan hu bing mi gels origin tide-cycle pusen soul reel dispatch curse weather lvpearl combos battle-patterns ults final-phases oracle godhand moxu-companion boss-resume settlement companion-growth daily bossaudit2 encsim pvp accounts gifts board i18n; do
  echo "── $t"
  npx tsx "tools/sim/$t.ts" > "/tmp/sim-$t.log" 2>&1 || { cat "/tmp/sim-$t.log"; echo "✗ $t 失敗"; exit 1; }
  tail -n 2 "/tmp/sim-$t.log"
done
echo "✓ 全部檢查通過"
