import React, { useMemo, useRef, useState } from 'react';
import { Bookmark as BookmarkIcon, Plus, Search, Trash2, Upload, Download, ExternalLink } from 'lucide-react';
import {
  Bookmark,
  loadBookmarks,
  saveBookmarks,
  normalizeUrl,
  newId,
  parseBookmarksHtml,
} from '../lib/bookmarks';

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

const BookmarksPage: React.FC = () => {
  const [items, setItems] = useState<Bookmark[]>(loadBookmarks);
  const [query, setQuery] = useState('');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [folder, setFolder] = useState('');
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const update = (next: Bookmark[]) => {
    setItems(next);
    saveBookmarks(next);
  };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    const full = normalizeUrl(url);
    update([
      { id: newId(), title: title.trim() || hostOf(full), url: full, folder: folder.trim(), createdAt: Date.now() },
      ...items,
    ]);
    setTitle('');
    setUrl('');
    setFolder('');
  };

  const importFile = async (file: File) => {
    const parsed = parseBookmarksHtml(await file.text());
    const known = new Set(items.map((b) => b.url));
    const fresh = parsed.filter((b) => !known.has(b.url));
    update([...fresh, ...items]);
    setMessage(`Imported ${fresh.length} bookmarks (${parsed.length - fresh.length} duplicates skipped)`);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'bookmarks.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = items.filter(
      (b) => !q || b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q) || b.folder.toLowerCase().includes(q),
    );
    const map = new Map<string, Bookmark[]>();
    filtered.forEach((b) => {
      const k = b.folder || 'Unsorted';
      map.set(k, [...(map.get(k) || []), b]);
    });
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [items, query]);

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between max-w-5xl">
          <div className="flex items-center text-xl font-bold text-blue-600">
            <BookmarkIcon className="w-6 h-6 mr-2" /> Bookmarks
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".html,.htm"
              className="hidden"
              data-testid="import-input"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importFile(f);
                e.target.value = '';
              }}
            />
            <button onClick={() => fileRef.current?.click()} className="flex items-center px-3 py-2 text-sm rounded-md bg-gray-100 hover:bg-gray-200">
              <Upload size={16} className="mr-1" /> Import
            </button>
            <button onClick={exportJson} className="flex items-center px-3 py-2 text-sm rounded-md bg-gray-100 hover:bg-gray-200">
              <Download size={16} className="mr-1" /> Export
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 max-w-5xl">
        <form onSubmit={add} className="bg-white rounded-lg shadow p-4 mb-6 grid gap-2 md:grid-cols-[1fr_2fr_1fr_auto]">
          <input className="border rounded-md px-3 py-2" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <input className="border rounded-md px-3 py-2" placeholder="URL" value={url} onChange={(e) => setUrl(e.target.value)} required />
          <input className="border rounded-md px-3 py-2" placeholder="Folder" value={folder} onChange={(e) => setFolder(e.target.value)} />
          <button className="flex items-center justify-center px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700">
            <Plus size={16} className="mr-1" /> Add
          </button>
        </form>

        <div className="relative mb-6">
          <Search size={16} className="absolute left-3 top-3 text-gray-400" />
          <input
            className="w-full border rounded-md pl-9 pr-3 py-2 bg-white"
            placeholder={`Search ${items.length} bookmarks`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {message && <p className="text-sm text-green-700 mb-4">{message}</p>}

        {items.length === 0 && (
          <div className="text-center text-gray-500 py-16">
            <BookmarkIcon className="w-10 h-10 mx-auto mb-3 text-gray-300" />
            <p>No bookmarks yet. Add one above, or import the HTML file exported from your browser.</p>
          </div>
        )}

        {groups.map(([name, list]) => (
          <section key={name} className="mb-6">
            <h2 className="text-sm font-semibold text-gray-500 uppercase mb-2">
              {name} <span className="font-normal">({list.length})</span>
            </h2>
            <ul className="bg-white rounded-lg shadow divide-y">
              {list.map((b) => (
                <li key={b.id} className="flex items-center justify-between px-4 py-3">
                  <a href={b.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 group">
                    <div className="font-medium text-gray-900 truncate group-hover:text-blue-600 flex items-center">
                      {b.title} <ExternalLink size={12} className="ml-1 opacity-0 group-hover:opacity-100" />
                    </div>
                    <div className="text-xs text-gray-500 truncate">{hostOf(b.url)}</div>
                  </a>
                  <button
                    aria-label={`Delete ${b.title}`}
                    onClick={() => update(items.filter((x) => x.id !== b.id))}
                    className="ml-3 p-2 text-gray-400 hover:text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
};

export default BookmarksPage;
