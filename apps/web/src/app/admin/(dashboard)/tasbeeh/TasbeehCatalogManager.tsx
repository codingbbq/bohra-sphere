'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { AdminTasbeehItem, UpsertAdminTasbeehPayload } from '@bohra-sphere/shared-types';
import { adminClientRequest } from '../../../../lib/admin-client';
import { cn } from '../../../../lib/cn';

interface Props {
  initialItems: AdminTasbeehItem[];
}

const OCCASIONS: Array<AdminTasbeehItem['occasion']> = [
  'DAILY',
  'FRIDAY',
  'RAMADAN',
  'MUHARRAM',
  'GENERAL',
];

export function TasbeehCatalogManager({ initialItems }: Props): React.JSX.Element {
  const router = useRouter();
  const [items, setItems] = useState<AdminTasbeehItem[]>(initialItems);
  const [occasionFilter, setOccasionFilter] = useState<string>('ALL');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [transliteration, setTransliteration] = useState('');
  const [arabicText, setArabicText] = useState('');
  const [meaning, setMeaning] = useState('');
  const [recommendedCount, setRecommendedCount] = useState(100);
  const [occasion, setOccasion] = useState<AdminTasbeehItem['occasion']>('DAILY');
  const [estimatedSeconds, setEstimatedSeconds] = useState(300);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const filtered = useMemo(() => {
    if (occasionFilter === 'ALL') return items;
    return items.filter((t) => t.occasion === occasionFilter);
  }, [items, occasionFilter]);

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setTransliteration('');
    setArabicText('');
    setMeaning('');
    setRecommendedCount(100);
    setOccasion('DAILY');
    setEstimatedSeconds(300);
    setIsFeatured(false);
    setIsActive(true);
    setDrawerOpen(true);
  };

  const openEdit = (item: AdminTasbeehItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setTransliteration(item.transliteration);
    setArabicText(item.arabicText ?? '');
    setMeaning(item.meaning);
    setRecommendedCount(item.recommendedCount);
    setOccasion(item.occasion);
    setEstimatedSeconds(item.estimatedSeconds);
    setIsFeatured(item.isFeatured);
    setIsActive(item.isActive);
    setDrawerOpen(true);
  };

  const handleQuickPatch = async (
    item: AdminTasbeehItem,
    body: { isActive?: boolean; isFeatured?: boolean },
  ) => {
    setBusyId(item.id);
    setFeedback(null);
    try {
      const updated = await adminClientRequest<AdminTasbeehItem>(`admin/tasbeeh/${item.id}`, {
        method: 'PATCH',
        body,
      });
      setItems((prev) =>
        prev.map((x) => {
          if (x.id === updated.id) return updated;
          if (body.isFeatured === true) return { ...x, isFeatured: false };
          return x;
        }),
      );
      setFeedback({
        type: 'success',
        text: body.isFeatured
          ? `Pinned '${updated.title}' as Today's Featured Tasbeeh.`
          : `Updated '${updated.title}'.`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setBusyId(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload: UpsertAdminTasbeehPayload = {
      title: title.trim(),
      transliteration: transliteration.trim(),
      arabicText: arabicText.trim() || undefined,
      meaning: meaning.trim(),
      recommendedCount: Number(recommendedCount),
      occasion,
      estimatedSeconds: Number(estimatedSeconds),
      isFeatured,
      isActive,
    };

    try {
      if (editingId) {
        const updated = await adminClientRequest<AdminTasbeehItem>(`admin/tasbeeh/${editingId}`, {
          method: 'PATCH',
          body: {
            ...payload,
            arabicText: arabicText.trim() || null,
          },
        });
        setItems((prev) =>
          prev.map((x) => {
            if (x.id === updated.id) return updated;
            if (updated.isFeatured) return { ...x, isFeatured: false };
            return x;
          }),
        );
        setFeedback({ type: 'success', text: `Saved Tasbeeh '${updated.title}'.` });
      } else {
        const created = await adminClientRequest<AdminTasbeehItem>('admin/tasbeeh', {
          method: 'POST',
          body: payload,
        });
        setItems((prev) => [
          ...(created.isFeatured ? prev.map((x) => ({ ...x, isFeatured: false })) : prev),
          created,
        ]);
        setFeedback({ type: 'success', text: `Created Tasbeeh '${created.title}'.` });
      }
      setDrawerOpen(false);
      router.refresh();
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: AdminTasbeehItem) => {
    setBusyId(item.id);
    try {
      await adminClientRequest(`admin/tasbeeh/${item.id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      setFeedback({ type: 'success', text: `Removed Tasbeeh '${item.title}'.` });
      router.refresh();
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {feedback && (
        <div
          role="status"
          className={cn(
            'flex items-center gap-2.5 rounded-xl border p-3.5 text-sm font-medium',
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-800',
          )}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 size={20} className="shrink-0 text-emerald-700" />
          ) : (
            <AlertCircle size={20} className="shrink-0 text-red-700" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-surface p-4">
        <div className="flex flex-wrap gap-2">
          {(['ALL', ...OCCASIONS] as const).map((occ) => (
            <button
              key={occ}
              type="button"
              onClick={() => setOccasionFilter(occ)}
              className={cn(
                'min-h-touch rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
                occasionFilter === occ
                  ? 'bg-brand text-white'
                  : 'border border-hairline bg-surface text-muted hover:text-ink',
              )}
            >
              {occ}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-touch items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          <Plus size={18} className="text-white" />
          <span>Add Tasbeeh</span>
        </button>
      </div>

      <section className="overflow-hidden rounded-xl border border-hairline bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-hairline bg-canvas text-xs font-medium uppercase tracking-wider text-muted">
                <th className="px-4 py-3">Tasbeeh & Transliteration</th>
                <th className="px-4 py-3">Arabic Script</th>
                <th className="px-4 py-3">Occasion & Goal</th>
                <th className="px-4 py-3">Featured</th>
                <th className="px-4 py-3">Visible</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map((item) => (
                <tr
                  key={item.id}
                  className={cn('hover:bg-canvas/60', !item.isActive && 'opacity-60')}
                >
                  <td className="max-w-xs px-4 py-3.5 align-top">
                    <div className="font-medium text-ink">{item.title}</div>
                    <div className="mt-0.5 text-xs text-muted">{item.transliteration}</div>
                  </td>

                  <td dir="rtl" className="px-4 py-3.5 align-top font-kanz text-xl leading-loose text-ink">
                    {item.arabicText || '—'}
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {item.occasion}
                    </span>
                    <div className="mt-1 text-xs font-medium text-muted tabular-nums">
                      Goal: {item.recommendedCount}x
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    {item.isFeatured ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                        <Star size={12} />
                        <span>Today’s Pick</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === item.id || !item.isActive}
                        onClick={() => void handleQuickPatch(item, { isFeatured: true })}
                        className="min-h-touch rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-canvas disabled:opacity-40"
                      >
                        Pin as Today’s
                      </button>
                    )}
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.isActive}
                      aria-label={`Show ${item.title}`}
                      disabled={busyId === item.id}
                      onClick={() => void handleQuickPatch(item, { isActive: !item.isActive })}
                      className={cn(
                        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors disabled:opacity-50',
                        item.isActive ? 'bg-brand' : 'bg-slate-300',
                      )}
                    >
                      <span
                        className={cn(
                          'h-5 w-5 rounded-full bg-surface transition-transform',
                          item.isActive ? 'translate-x-5' : 'translate-x-0',
                        )}
                      />
                    </button>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-right align-top">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="min-h-touch rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-canvas"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${item.title}`}
                        disabled={busyId === item.id}
                        onClick={() => void handleDelete(item)}
                        className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-lg border border-red-200 bg-red-50 p-2 text-red-700 hover:bg-red-100 disabled:opacity-50"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-ink/40"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="flex h-screen w-full max-w-2xl flex-col border-l border-hairline bg-surface"
          >
            <div className="flex items-center justify-between gap-4 border-b border-hairline px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-ink">
                  {editingId ? 'Edit Tasbeeh Entry' : 'Add Tasbeeh to Catalog'}
                </h2>
                <p className="text-xs text-muted">
                  Verify RTL Arabic diacritics legibility in the live Sacred Zone preview
                </p>
              </div>
              <button
                type="button"
                aria-label="Close drawer"
                className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-lg border border-hairline bg-surface text-muted hover:bg-canvas hover:text-ink"
                onClick={() => setDrawerOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-6">
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Salawat ala Muhammad wa Aale Muhammad"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                  Arabic Script (with Harakat / Diacritics)
                </label>
                <input
                  type="text"
                  dir="rtl"
                  className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 font-kanz text-xl leading-loose text-ink focus:border-brand focus:outline-none"
                  value={arabicText}
                  onChange={(e) => setArabicText(e.target.value)}
                  placeholder="اللّهُمّ صَلّ عَلَى مُحَمّدٍ وَآلِ مُحَمّدٍ"
                />
                {arabicText.trim() && (
                  <div className="mt-2">
                    <div className="mb-1 text-xs text-muted">
                      Sacred Zone RTL Diacritic Preview:
                    </div>
                    <div
                      dir="rtl"
                      className="rounded-xl border border-hairline bg-canvas p-4 font-kanz text-2xl leading-loose text-ink"
                    >
                      {arabicText}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                  Transliteration *
                </label>
                <input
                  type="text"
                  required
                  className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                  value={transliteration}
                  onChange={(e) => setTransliteration(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                  English Meaning / Reflection *
                </label>
                <textarea
                  required
                  rows={3}
                  className="w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                  value={meaning}
                  onChange={(e) => setMeaning(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                    Occasion
                  </label>
                  <select
                    className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    value={occasion}
                    onChange={(e) =>
                      setOccasion(e.target.value as AdminTasbeehItem['occasion'])
                    }
                  >
                    {OCCASIONS.map((occ) => (
                      <option key={occ} value={occ}>
                        {occ}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                    Goal Count *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    required
                    className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink tabular-nums focus:border-brand focus:outline-none"
                    value={recommendedCount}
                    onChange={(e) => setRecommendedCount(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                    Est. Seconds
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={7200}
                    className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink tabular-nums focus:border-brand focus:outline-none"
                    value={estimatedSeconds}
                    onChange={(e) => setEstimatedSeconds(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 rounded border-hairline text-brand"
                  />
                  <span>Visible in Tasbeeh Library</span>
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="h-4 w-4 rounded border-hairline text-brand"
                  />
                  <span>Pin as Today’s Featured Tasbeeh</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-hairline bg-canvas px-6 py-4">
              <button
                type="button"
                className="min-h-touch rounded-lg border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-canvas"
                onClick={() => setDrawerOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-touch rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Tasbeeh'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
