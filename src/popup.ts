import { readBookmarks } from './shared/bookmarks';
import { byId } from './shared/dom';
import {
  applyToDocument,
  getMessages,
  formatItemCount as i18nFormatItemCount,
  type MessageDictionary,
  type MessageKey,
  normalizeLanguage,
  t as translate
} from './shared/i18n';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from './shared/settings';
import type { Settings } from './shared/types';
import {
  KEYWORD_PATTERN_RE,
  MAX_LONG_POST_THRESHOLD,
  MIN_LONG_POST_THRESHOLD,
  normalizeCicadaLevel,
  normalizeFilterScope,
  normalizeLongPostThreshold
} from './shared/util';

/* ============================================================================
 * 状態
 * ========================================================================= */

let state: Settings = { ...DEFAULT_SETTINGS };
let messages: MessageDictionary = getMessages(state.language);

/* ============================================================================
 * トグル定義
 *
 * チェックボックスは仕様上ほぼ「state[key] = checked → save」を繰り返すため、
 * テーブルに正規化することで重複を排除している。`rerender=true` のものは
 * 保存後に UI 連動更新（キーワード欄の disable など）が必要なため再描画する。
 * ========================================================================= */

type ToggleSetting =
  | 'hideHoverCard'
  | 'hideVideos'
  | 'hideImages'
  | 'hideReposts'
  | 'hideUrlPosts'
  | 'expandShowMore'
  | 'hideKeywords'
  | 'hideLongPostAccounts'
  | 'enableBookmarks'
  | 'showDescriptions';

interface ToggleDef {
  id: string;
  setting: ToggleSetting;
  rerender?: boolean;
}

const TOGGLES: ToggleDef[] = [
  { id: 'toggle-hover', setting: 'hideHoverCard' },
  { id: 'toggle-video', setting: 'hideVideos' },
  { id: 'toggle-image', setting: 'hideImages' },
  { id: 'toggle-repost', setting: 'hideReposts' },
  { id: 'toggle-url', setting: 'hideUrlPosts' },
  { id: 'toggle-expand-more', setting: 'expandShowMore' },
  { id: 'toggle-keyword', setting: 'hideKeywords', rerender: true },
  { id: 'toggle-longpost', setting: 'hideLongPostAccounts', rerender: true },
  { id: 'toggle-bookmarks', setting: 'enableBookmarks' },
  { id: 'toggle-descriptions', setting: 'showDescriptions', rerender: true }
];

/* ============================================================================
 * DOM 参照
 * ========================================================================= */

const toggleEls = TOGGLES.reduce(
  (acc, { id, setting }) => {
    acc[setting] = byId<HTMLInputElement>(id);
    return acc;
  },
  {} as Record<ToggleSetting, HTMLInputElement>
);

const els = {
  pause: byId<HTMLButtonElement>('toggle-disable-all'),
  pauseLabel: byId<HTMLElement>('pause-label'),
  filterControls: byId<HTMLElement>('filter-controls'),
  savingControl: byId<HTMLElement>('saving-control'),
  cicadaRadios: document.querySelectorAll<HTMLInputElement>('input[name="cicada-level"]'),
  scopeRadios: document.querySelectorAll<HTMLInputElement>('input[name="filter-scope"]'),
  languageSelect: byId<HTMLSelectElement>('language-select'),
  keywordSection: byId<HTMLElement>('keyword-section'),
  keywordInput: byId<HTMLInputElement>('keyword-input'),
  keywordAdd: byId<HTMLButtonElement>('keyword-add'),
  keywordList: byId<HTMLUListElement>('keyword-list'),
  keywordCount: byId<HTMLElement>('keyword-count'),
  keywordError: byId<HTMLElement>('keyword-error'),
  openBookmarks: byId<HTMLButtonElement>('open-bookmarks'),
  bookmarkCount: byId<HTMLElement>('bookmark-count'),
  longPostThreshold: byId<HTMLInputElement>('longpost-threshold')
};

/* ============================================================================
 * i18n / 共通ヘルパ
 * ========================================================================= */

function tr(key: MessageKey, values?: Record<string, string | number>): string {
  return translate(messages, key, values);
}

function formatCount(count: number): string {
  return i18nFormatItemCount(normalizeLanguage(state.language), count);
}

function applyLanguage(): void {
  const normalized = normalizeLanguage(state.language);
  state.language = normalized;
  messages = getMessages(normalized);
  applyToDocument(normalized);
  els.languageSelect.value = normalized;
}

/* ============================================================================
 * キーワードバリデーション
 * ========================================================================= */

function isRegexKeyword(kw: string): boolean {
  return KEYWORD_PATTERN_RE.test(kw);
}

function validateRegex(kw: string): string | null {
  const m = kw.match(KEYWORD_PATTERN_RE);
  if (!m) return null;
  try {
    new RegExp(m[1] ?? '', m[2] ?? '');
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

/* ============================================================================
 * ストレージ I/O
 * ========================================================================= */

function persistSetting(key: keyof Settings): void {
  void saveSettings({ [key]: state[key] });
}

async function refreshBookmarkCount(): Promise<void> {
  const count = Object.keys(await readBookmarks()).length;
  els.bookmarkCount.textContent = formatCount(count);
  els.bookmarkCount.hidden = count === 0;
}

/* ============================================================================
 * 描画
 * ========================================================================= */

function showError(msg: string): void {
  els.keywordError.textContent = msg;
}

function render(): void {
  applyLanguage();

  TOGGLES.forEach(({ setting }) => {
    toggleEls[setting].checked = state[setting];
  });

  els.cicadaRadios.forEach((r) => {
    r.checked = Number(r.value) === state.cicadaMode;
  });

  els.scopeRadios.forEach((r) => {
    r.checked = r.value === state.filterScope;
  });

  document.body.classList.toggle('show-descriptions', state.showDescriptions);
  document.body.classList.toggle('is-paused', state.disableAll);

  els.pauseLabel.textContent = tr(state.disableAll ? 'resume' : 'pause');
  els.filterControls.inert = state.disableAll;
  els.savingControl.inert = state.disableAll;
  els.keywordSection.inert = !state.hideKeywords;
  els.keywordCount.textContent = formatCount(state.keywords.length);

  els.longPostThreshold.value = String(state.longPostThreshold);
  els.longPostThreshold.disabled = !state.hideLongPostAccounts;
  els.longPostThreshold.min = String(MIN_LONG_POST_THRESHOLD);
  els.longPostThreshold.max = String(MAX_LONG_POST_THRESHOLD);

  els.keywordList.innerHTML = '';
  if (state.keywords.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = tr('noHiddenKeywords');
    els.keywordList.appendChild(li);
    return;
  }

  state.keywords.forEach((kw, idx) => {
    const li = document.createElement('li');
    if (isRegexKeyword(kw)) li.classList.add('regex');

    const span = document.createElement('span');
    span.className = 'keyword-text';
    span.textContent = kw;
    li.appendChild(span);

    if (isRegexKeyword(kw)) {
      const badge = document.createElement('span');
      badge.className = 'regex-badge';
      badge.textContent = 'regex';
      li.appendChild(badge);
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'remove-btn';
    btn.title = tr('remove');
    btn.setAttribute('aria-label', tr('remove'));
    btn.textContent = '×';
    btn.addEventListener('click', () => removeKeyword(idx));
    li.appendChild(btn);

    els.keywordList.appendChild(li);
  });
}

/* ============================================================================
 * キーワード追加・削除
 * ========================================================================= */

function addKeyword(): void {
  const value = els.keywordInput.value.trim();
  if (!value) return;
  const err = validateRegex(value);
  if (err) {
    showError(tr('invalidRegex', { error: err }));
    return;
  }
  showError('');
  if (state.keywords.includes(value)) {
    els.keywordInput.value = '';
    return;
  }
  state.keywords.push(value);
  persistSetting('keywords');
  render();
  els.keywordInput.value = '';
  els.keywordInput.focus();
}

function removeKeyword(idx: number): void {
  state.keywords.splice(idx, 1);
  persistSetting('keywords');
  render();
}

/* ============================================================================
 * イベント配線
 * ========================================================================= */

TOGGLES.forEach(({ setting, rerender }) => {
  toggleEls[setting].addEventListener('change', () => {
    state[setting] = toggleEls[setting].checked;
    persistSetting(setting);
    if (rerender) render();
  });
});

els.pause.addEventListener('click', () => {
  state.disableAll = !state.disableAll;
  persistSetting('disableAll');
  render();
});

els.cicadaRadios.forEach((r) => {
  r.addEventListener('change', () => {
    if (!r.checked) return;
    state.cicadaMode = normalizeCicadaLevel(r.value);
    persistSetting('cicadaMode');
  });
});

els.scopeRadios.forEach((r) => {
  r.addEventListener('change', () => {
    if (!r.checked) return;
    state.filterScope = normalizeFilterScope(r.value);
    persistSetting('filterScope');
  });
});

els.languageSelect.addEventListener('change', () => {
  state.language = normalizeLanguage(els.languageSelect.value);
  showError('');
  persistSetting('language');
  render();
  void refreshBookmarkCount();
});

els.keywordAdd.addEventListener('click', addKeyword);

els.keywordInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    addKeyword();
  }
});

els.keywordInput.addEventListener('input', () => {
  if (els.keywordError.textContent) showError('');
});

function commitLongPostThreshold(): void {
  const next = normalizeLongPostThreshold(els.longPostThreshold.value);
  if (next === state.longPostThreshold) {
    els.longPostThreshold.value = String(next);
    return;
  }
  state.longPostThreshold = next;
  els.longPostThreshold.value = String(next);
  persistSetting('longPostThreshold');
}

els.longPostThreshold.addEventListener('change', commitLongPostThreshold);
els.longPostThreshold.addEventListener('blur', commitLongPostThreshold);
els.longPostThreshold.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    commitLongPostThreshold();
    els.longPostThreshold.blur();
  }
});

els.openBookmarks.addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('src/bookmarks.html') });
  window.close();
});

/* ============================================================================
 * 初期化
 * ========================================================================= */

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.bookmarks) void refreshBookmarkCount();
  if (area === 'sync' && changes.disableAll && changes.disableAll.newValue !== state.disableAll) {
    state.disableAll = changes.disableAll.newValue === true;
    render();
  }
});

void (async () => {
  state = await loadSettings();
  render();
  await refreshBookmarkCount();
})();
