/**
 * バックグラウンド (service worker) の役割：
 *  1. X 以外のタブでツールバーアイコンを無効化（視覚フィードバック）
 *  2. ユーザーが割り当てたショートカット（`toggle-pause`）で
 *     `disableAll` 設定をトグルする
 */

import { type BookmarkChange, readBookmarks } from './shared/bookmarks';
import { loadSettings, saveSettings } from './shared/settings';

const X_HOST_RE = /^https:\/\/(x\.com|twitter\.com)(\/|$)/;

function isXUrl(url: string | undefined): boolean {
  return typeof url === 'string' && X_HOST_RE.test(url);
}

function updateActionForTab(tab: chrome.tabs.Tab | undefined): void {
  if (!tab || typeof tab.id !== 'number' || tab.id < 0) return;
  const url = tab.url ?? tab.pendingUrl ?? '';
  try {
    if (isXUrl(url)) {
      chrome.action.enable(tab.id);
    } else {
      chrome.action.disable(tab.id);
    }
  } catch {
    // service worker のライフサイクル都合で稀にタブが消えていることがあるため握りつぶす
  }
}

chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
  // URL が変わった or 読み込み状態が変わった時だけ更新（無駄な API 呼び出しを避ける）
  if (changeInfo.url || changeInfo.status === 'loading' || changeInfo.status === 'complete') {
    updateActionForTab(tab);
  }
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    updateActionForTab(tab);
  } catch {
    // 削除直後のタブにアクセスしたケースを握りつぶす
  }
});

/** インストール直後・ブラウザ起動直後に既存タブの有効/無効を一括同期する。 */
async function initAllTabs(): Promise<void> {
  try {
    const tabs = await chrome.tabs.query({});
    tabs.forEach(updateActionForTab);
  } catch {
    // ignore
  }
}

chrome.runtime.onInstalled.addListener(initAllTabs);
chrome.runtime.onStartup.addListener(initAllTabs);

/* ============================================================================
 * コマンドハンドラ（ショートカットキー）
 *
 * `chrome://extensions/shortcuts` でユーザーが任意のキーを割り当てる。
 * デフォルトキーは未設定（manifest 側で suggested_key を持たない）。
 * ========================================================================= */

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'toggle-pause') return;
  try {
    const settings = await loadSettings();
    await saveSettings({ disableAll: !settings.disableAll });
    // saveSettings → chrome.storage.onChanged が popup と全 X タブの content
    // script に伝播し、それぞれが自前の再描画/再適用を行う。
  } catch {
    // ストレージアクセス失敗時は無視（次回コマンド受信時に再試行）
  }
});

// Serialize read–modify–write across extension pages and all X tabs.
let pendingBookmarkWrite = Promise.resolve();

async function applyBookmarkChange(change: BookmarkChange): Promise<void> {
  const bookmarks = await readBookmarks();
  if (change.type === 'bookmark.save') {
    const { bookmark } = change;
    if (!/^\d+$/.test(bookmark.id)) throw new Error('Invalid post ID');
    if (Object.hasOwn(bookmarks, bookmark.id)) return;
    bookmarks[bookmark.id] = bookmark;
  } else {
    for (const id of change.ids) delete bookmarks[id];
  }
  await chrome.storage.local.set({ bookmarks });
}

chrome.runtime.onMessage.addListener((change: BookmarkChange, _sender, respond) => {
  if (change?.type !== 'bookmark.save' && change?.type !== 'bookmark.remove') return;
  const write = pendingBookmarkWrite.then(() => applyBookmarkChange(change));
  pendingBookmarkWrite = write.then(
    () => respond({ ok: true }),
    () => respond({ ok: false })
  );
  return true;
});
