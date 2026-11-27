# Quiet X

[日本語](./README.md) · [English](./README-en.md)

Hide videos when you come to X to read. Mute posts that mention the season finale until you’ve seen it. Quiet X gives you control over what shows up in your timeline.

**[Add Quiet X from the Chrome Web Store](https://chromewebstore.google.com/detail/quiet-x/fnmainhkhgdcblihmadhinloliojahne?hl=en)**

![Quiet X set to hide videos and images in the For you feed](./store/en/01-reading.jpg)

## Make For you a text-first feed

Open X, click Quiet X in the toolbar, and choose **For you** under **Apply to**. Turn on the video and image filters. You can still see photos and videos in Following. To see the unfiltered timeline again, pause Quiet X in the popup.

## Leave the spoilers for later

Add a word to **Hidden keywords** to hide posts that mention it. For example, add “finale” while you catch up on a show. You can also use a regular expression.

![A sample timeline before and after adding “finale” to Hidden keywords. Two posts remain visible.](./store/en/02-keywords.jpg)

## Find that post again

Turn on **Enable post saving**, then click the star on any post you want to keep. Open **Saved posts** to find it by text, author, or @handle. You can also sort your collection or export it as JSON.

![A search for “bookshop” finds a sample post about a red clothbound book in Saved posts.](./store/en/03-saved-posts.jpg)

### More controls

- Hide reposts, posts with links, or the profile cards that appear on hover.
- Hide posts from accounts when you encounter a post over your chosen character limit.
- Expand “Show more” automatically. Use Zen mode to hide side menus or engagement counts.
- Use the popup in English or Japanese. Open it with `Alt + Shift + X`.

## Storage and permissions

Filters run in your browser. Preferences and keywords use Chrome’s sync storage. Starred posts stay in this Chrome profile on this device. Quiet X reads timelines on `x.com` and `twitter.com`. It has no analytics or tracking. [Privacy policy](./PRIVACY.md) · [Report an issue](https://github.com/nagahara-naoki/quietX/issues)

## Development

Built with Vite + TypeScript + Biome.

### Setup

```sh
npm install
```

### Scripts

| Command             | Purpose                               |
| ------------------- | ------------------------------------- |
| `npm run dev`       | Vite dev mode (HMR, updates `dist/`)  |
| `npm run build`     | Production build (outputs to `dist/`) |
| `npm run typecheck` | TypeScript type-check only            |
| `npm run check`     | Biome format + lint in one shot       |
| `npm run format`    | Biome format only                     |
| `npm run lint`      | Biome lint only                       |

### Load into Chrome

1. Run `npm run build`
2. Open `chrome://extensions/` in Chrome
3. Enable "Developer mode"
4. Click "Load unpacked" and select the `dist/` directory

While `npm run dev` is running, file changes are reflected in `dist/`. Reload the extension from the management page to pick up updates.

### Directory layout

```
src/
├── background.ts          … service worker
├── popup.html / .ts / .css
├── bookmarks.html / .ts / .css
├── content/
│   ├── block.ts / .css    … timeline filters
│   └── bookmarks.ts       … post extraction and save buttons
└── shared/                … translations, settings, bookmark operations, and utilities
public/
├── _locales/              … Chrome Web Store localization
└── icons/                 … extension icons
manifest.config.ts         … manifest definition (works with vite.config.ts)
```

## License

The bundled Tabler Icons are available under the [MIT license](./public/licenses/tabler-icons.txt).
