export interface Bookmark {
  id: string;
  title: string;
  url: string;
  folder: string;
  createdAt: number;
}

const KEY = 'otka.bookmarks';

export const loadBookmarks = (): Bookmark[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
};

export const saveBookmarks = (items: Bookmark[]) =>
  localStorage.setItem(KEY, JSON.stringify(items));

export const normalizeUrl = (url: string) => {
  const u = url.trim();
  return /^[a-z][a-z0-9+.-]*:/i.test(u) ? u : `https://${u}`;
};

export const newId = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

// Parses a browser-exported bookmarks file (Netscape HTML: Chrome, Firefox, Edge, Safari).
export const parseBookmarksHtml = (html: string): Bookmark[] => {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const out: Bookmark[] = [];
  doc.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href') || '';
    if (!/^https?:/i.test(href)) return;
    let folder = '';
    const dl = a.closest('dl');
    const h3 = dl?.previousElementSibling;
    if (h3 && h3.tagName === 'H3') folder = h3.textContent?.trim() || '';
    else {
      const prev = dl?.parentElement?.previousElementSibling;
      if (prev && prev.tagName === 'H3') folder = prev.textContent?.trim() || '';
    }
    const addDate = Number(a.getAttribute('add_date')) * 1000;
    out.push({
      id: newId(),
      title: a.textContent?.trim() || href,
      url: href,
      folder,
      createdAt: addDate || Date.now(),
    });
  });
  return out;
};
