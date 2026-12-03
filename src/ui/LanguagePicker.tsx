import { useState } from 'preact/hooks';
import { changeLanguage, language, type Language } from '../i18n/language';

export function LanguagePicker() {
  const [error, setError] = useState(false);
  return (
    <div class="language-picker">
      <label>
        <span>遊戲語言</span>
        <select aria-label="遊戲語言" value={language} onChange={(event) => {
          try { changeLanguage(event.currentTarget.value as Language); }
          catch { event.currentTarget.value = language; setError(true); }
        }}>
          <option value="zh-Hant" data-l10n="off">繁體中文</option>
          <option value="en" data-l10n="off">English</option>
        </select>
      </label>
      {error && <p class="small warn-text" role="alert">無法儲存語言設定。</p>}
    </div>
  );
}
