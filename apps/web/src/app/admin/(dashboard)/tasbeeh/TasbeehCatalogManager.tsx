'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AdminTasbeehItem, UpsertAdminTasbeehPayload } from '@bohra-sphere/shared-types';
import { adminClientRequest } from '../../../../lib/admin-client';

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
          ? `Pinned '${updated.title}' as Today’s Featured Tasbeeh.`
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
    <div>
      {feedback && (
        <div
          role="status"
          className={`admin-alert ${
            feedback.type === 'success' ? 'admin-alert-success' : 'admin-alert-error'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div
        className="admin-card"
        style={{
          marginBottom: '1.25rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {(['ALL', ...OCCASIONS] as const).map((occ) => (
            <button
              key={occ}
              type="button"
              onClick={() => setOccasionFilter(occ)}
              className={`admin-btn ${
                occasionFilter === occ ? 'admin-btn-primary' : 'admin-btn-secondary'
              }`}
              style={{ padding: '0.42rem 0.8rem', fontSize: '0.82rem' }}
            >
              {occ}
            </button>
          ))}
        </div>

        <button type="button" onClick={openCreate} className="admin-btn admin-btn-primary">
          ＋ Add Tasbeeh / Dhikr
        </button>
      </div>

      <section className="admin-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tasbeeh & Transliteration</th>
                <th>Arabic Script (RTL)</th>
                <th>Occasion & Goal</th>
                <th>Today’s Featured</th>
                <th>Visible</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id} style={{ opacity: item.isActive ? 1 : 0.58 }}>
                  <td style={{ maxWidth: '300px' }}>
                    <div style={{ fontWeight: 800, color: '#0f172a' }}>{item.title}</div>
                    <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '0.15rem' }}>
                      {item.transliteration}
                    </div>
                  </td>

                  <td style={{ direction: 'rtl', fontSize: '1.18rem', lineHeight: 1.8, color: '#1b4d3e' }}>
                    {item.arabicText || '—'}
                  </td>

                  <td>
                    <span className="admin-badge badge-cyan">{item.occasion}</span>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, marginTop: '0.25rem' }}>
                      Goal: {item.recommendedCount}×
                    </div>
                  </td>

                  <td>
                    {item.isFeatured ? (
                      <span className="admin-badge badge-amber">★ Today’s Tasbeeh</span>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === item.id || !item.isActive}
                        onClick={() => void handleQuickPatch(item, { isFeatured: true })}
                        className="admin-btn admin-btn-secondary"
                        style={{ padding: '0.3rem 0.65rem', fontSize: '0.76rem' }}
                      >
                        Pin as Today’s
                      </button>
                    )}
                  </td>

                  <td>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.isActive}
                      aria-label={`Show ${item.title}`}
                      disabled={busyId === item.id}
                      onClick={() => void handleQuickPatch(item, { isActive: !item.isActive })}
                      className={`admin-switch ${
                        item.isActive ? 'admin-switch-on' : 'admin-switch-off'
                      }`}
                    >
                      <span className="admin-switch-knob" />
                    </button>
                  </td>

                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="admin-btn admin-btn-secondary"
                      style={{ padding: '0.38rem 0.7rem', marginRight: '0.4rem' }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleDelete(item)}
                      className="admin-btn admin-btn-danger"
                      style={{ padding: '0.38rem 0.65rem' }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {drawerOpen && (
        <div className="admin-backdrop" role="dialog" aria-modal="true">
          <form onSubmit={handleSave} className="admin-drawer">
            <div className="admin-drawer-header">
              <div>
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                  {editingId ? 'Edit Tasbeeh Entry' : 'Add Tasbeeh to Catalog'}
                </h2>
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Verify RTL Arabic diacritics legibility in the live Sacred Zone preview
                </div>
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setDrawerOpen(false)}
              >
                ✕ Close
              </button>
            </div>

            <div className="admin-drawer-body">
              <div>
                <label className="admin-label">Title *</label>
                <input
                  type="text"
                  required
                  className="admin-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Salawat ala Muhammad wa Aale Muhammad"
                />
              </div>

              <div>
                <label className="admin-label">Arabic Script (with Harakat / Diacritics)</label>
                <input
                  type="text"
                  dir="rtl"
                  className="admin-input"
                  style={{ fontSize: '1.2rem', lineHeight: 1.8 }}
                  value={arabicText}
                  onChange={(e) => setArabicText(e.target.value)}
                  placeholder="اللّهُمّ صَلّ عَلَى مُحَمّدٍ وَآلِ مُحَمّدٍ"
                />
                {arabicText.trim() && (
                  <div style={{ marginTop: '0.5rem' }}>
                    <div className="admin-field-hint" style={{ marginBottom: '0.25rem' }}>
                      Sacred Zone RTL Diacritic Preview (1.9× line-height):
                    </div>
                    <div className="admin-arabic-preview">{arabicText}</div>
                  </div>
                )}
              </div>

              <div>
                <label className="admin-label">Transliteration *</label>
                <input
                  type="text"
                  required
                  className="admin-input"
                  value={transliteration}
                  onChange={(e) => setTransliteration(e.target.value)}
                />
              </div>

              <div>
                <label className="admin-label">English Meaning / Reflection *</label>
                <textarea
                  required
                  className="admin-textarea"
                  value={meaning}
                  onChange={(e) => setMeaning(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="admin-label">Occasion</label>
                  <select
                    className="admin-select"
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
                  <label className="admin-label">Goal Count *</label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    required
                    className="admin-input"
                    value={recommendedCount}
                    onChange={(e) => setRecommendedCount(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="admin-label">Est. Seconds</label>
                  <input
                    type="number"
                    min={10}
                    max={7200}
                    className="admin-input"
                    value={estimatedSeconds}
                    onChange={(e) => setEstimatedSeconds(Number(e.target.value))}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '0.86rem' }}>
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  <span>Visible in Tasbeeh Library</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '0.86rem' }}>
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                  />
                  <span>Pin as Today’s Featured Tasbeeh</span>
                </label>
              </div>
            </div>

            <div className="admin-drawer-footer">
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setDrawerOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className="admin-btn admin-btn-primary">
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Tasbeeh'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
