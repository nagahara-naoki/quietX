import type { Bookmark, BookmarkMap } from './types';

export type BookmarkChange =
  | { type: 'bookmark.save'; bookmark: Bookmark }
  | { type: 'bookmark.remove'; ids: string[] };

export async function readBookmarks(): Promise<BookmarkMap> {
  const { bookmarks } = await chrome.storage.local.get<{ bookmarks: BookmarkMap }>({
    bookmarks: {}
  });
  return bookmarks;
}

export async function changeBookmarks(change: BookmarkChange): Promise<void> {
  const result = await chrome.runtime.sendMessage<BookmarkChange, { ok: boolean }>(change);
  if (!result?.ok) throw new Error('Could not update bookmarks');
}
