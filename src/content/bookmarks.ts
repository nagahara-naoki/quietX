import { changeBookmarks } from '../shared/bookmarks';
import { DEFAULT_LANGUAGE, getMessages, normalizeLanguage } from '../shared/i18n';
import type { Bookmark, BookmarkMap, Language } from '../shared/types';

const ARTICLE_SELECTOR = 'article[role="article"]';
const ATTR_BM_BUTTON = 'data-xf-bm-button';
let bookmarkedIds = new Set<string>();
let messages = getMessages(DEFAULT_LANGUAGE);

export function setBookmarkLanguage(language: Language): void {
  messages = getMessages(normalizeLanguage(language));
}

export function setSavedBookmarks(bookmarks: BookmarkMap): void {
  bookmarkedIds = new Set(Object.keys(bookmarks));
  refreshBookmarkButtonLabels();
}

/** article 要素から保存に必要な情報を抜き出す。失敗時は null。 */
function extractTweetData(article: HTMLElement): Bookmark | null {
  const timeEl = article.querySelector('time');
  const linkEl = timeEl?.closest('a');
  const url = linkEl?.href ?? '';
  const idMatch = url.match(/\/status\/(\d+)/);
  if (!idMatch?.[1]) return null;
  const id = idMatch[1];

  const textEl = article.querySelector('[data-testid="tweetText"]');
  const text = textEl?.textContent ?? '';

  // X の "User-Name" 要素は「表示名 @handle ・ 時刻」の連結テキストになるため
  // 区切り文字（`@` と `·`）でパースして 2 値に分解している。
  let displayName = '';
  let handle = '';
  const userEl = article.querySelector('[data-testid="User-Name"]');
  if (userEl) {
    const fullText = userEl.textContent ?? '';
    const atIdx = fullText.indexOf('@');
    if (atIdx > 0) {
      displayName = fullText.substring(0, atIdx).trim();
      const rest = fullText.substring(atIdx);
      const dotIdx = rest.indexOf('·');
      handle = (dotIdx > 0 ? rest.substring(0, dotIdx) : rest).trim();
    } else {
      displayName = fullText.trim();
    }
  }

  const datetime = timeEl?.getAttribute('datetime') ?? '';
  const images = Array.from(
    article.querySelectorAll<HTMLImageElement>('[data-testid="tweetPhoto"] img')
  )
    .map((img) => img.src)
    .filter(Boolean);

  return { id, url, text, displayName, handle, datetime, images, savedAt: Date.now() };
}

function createBookmarkIcon(isSaved: boolean): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'xf-bookmark-icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');

  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute(
    'd',
    'M12 2.75l2.84 5.75 6.35.92-4.59 4.47 1.08 6.32L12 17.22l-5.68 2.99 1.08-6.32-4.59-4.47 6.35-.92L12 2.75z'
  );
  path.setAttribute('fill', isSaved ? 'currentColor' : 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.8');
  path.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(path);
  return svg;
}

function updateBookmarkButtonState(btn: HTMLButtonElement, id: string): void {
  const isSaved = bookmarkedIds.has(id);
  btn.replaceChildren(createBookmarkIcon(isSaved));
  btn.classList.toggle('xf-saved', isSaved);
  btn.title = messages[isSaved ? 'removeFromQuietX' : 'saveToQuietX'];
  btn.setAttribute('aria-pressed', String(isSaved));
  btn.setAttribute('aria-label', btn.title);
}

export function refreshBookmarkButtonLabels(): void {
  document.querySelectorAll<HTMLButtonElement>(`[${ATTR_BM_BUTTON}]`).forEach((btn) => {
    const id = btn.getAttribute(ATTR_BM_BUTTON);
    if (id) updateBookmarkButtonState(btn, id);
  });
}

function createBookmarkButton(tweetData: Bookmark): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'xf-bookmark-btn';
  btn.setAttribute(ATTR_BM_BUTTON, tweetData.id);
  updateBookmarkButtonState(btn, tweetData.id);
  btn.addEventListener('click', async (e) => {
    e.stopPropagation();
    e.preventDefault();
    // クリック時点で article から最新データを抽出し直す（編集や時刻表示の変化に追従）
    const article = btn.closest<HTMLElement>('article');
    const fresh = article ? extractTweetData(article) : tweetData;
    const bookmark = fresh ?? tweetData;
    btn.disabled = true;
    try {
      await changeBookmarks(
        bookmarkedIds.has(bookmark.id)
          ? { type: 'bookmark.remove', ids: [bookmark.id] }
          : { type: 'bookmark.save', bookmark }
      );
    } catch {
      btn.title = messages.bookmarkWriteError;
      btn.setAttribute('aria-label', btn.title);
    } finally {
      btn.disabled = false;
    }
  });
  return btn;
}

export function injectBookmarkButtons(): void {
  document.querySelectorAll<HTMLElement>(ARTICLE_SELECTOR).forEach((article) => {
    const likeBtn = article.querySelector<HTMLElement>(
      '[data-testid="like"], [data-testid="unlike"]'
    );
    const actionBar = likeBtn?.closest<HTMLElement>('[role="group"]');
    if (!actionBar) return;
    const tweetData = extractTweetData(article);
    if (!tweetData) return;
    if (actionBar.querySelector(`[${ATTR_BM_BUTTON}="${tweetData.id}"]`)) return;
    actionBar.appendChild(createBookmarkButton(tweetData));
  });
}

/** トグルが OFF になったとき、注入済みの★ボタンを DOM から取り除く。 */
export function removeBookmarkButtons(): void {
  document.querySelectorAll<HTMLElement>(`[${ATTR_BM_BUTTON}]`).forEach((btn) => {
    btn.remove();
  });
}
