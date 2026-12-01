import { defineConfig } from 'vite';
import changelog from './src/data/changelog.json';

export default defineConfig({
  base: './',
  esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
  // 圖片一律輸出成獨立檔案：角色圖是用到才載入的，內嵌進程式碼反而讓第一次開啟變慢
  // 主程式約 640KB（戰鬥、抽卡、結局另外載入），警告門檻設在 800KB，超過代表又變肥了
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 800 },
  plugins: [{
    // 打包時輸出 version.json，讓正在玩的人可以偵測到新版本
    name: 'version-file',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: changelog[0].version }) });
    },
  }],
});
