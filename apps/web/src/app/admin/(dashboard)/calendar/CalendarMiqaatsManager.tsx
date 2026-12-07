'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AdminMiqaatItem,
  AdminTasbeehItem,
  AdminZiyaratSiteItem,
  getTodayIsoDate,
  gregorianToMisri,
  MiqaatCategory,
  MiqaatImportance,
  MISRI_MONTHS,
  misriToGregorian,
  UpsertAdminMiqaatPayload,
} from '@bohra-sphere/shared-types';
import { adminClientRequest } from '../../../../lib/admin-client';

interface Props {
  initialMiqaats: AdminMiqaatItem[];
  tasbeehOptions: AdminTasbeehItem[];
  ziyaratOptions: AdminZiyaratSiteItem[];
}

type ViewMode = 'HORIZON_30' | 'HORIZON_90' | 'HORIZON_365' | 'MASTER_12M';

const CATEGORIES: MiqaatCategory[] = ['MILAD', 'URUS', 'EID', 'ASHARA', 'MIQAAT', 'AYYAM'];
const IMPORTANCE_LEVELS: MiqaatImportance[] = ['MAJOR', 'SIGNIFICANT', 'OBSERVANCE'];

interface FormState {
  id?: string;
  title: string;
  subtitle: string;
  scheduleType: 'RECURRING' | 'YEAR_SPECIFIC' | 'GREGORIAN_OVERRIDE';
  hijriYear: number;
  hijriMonth: number;
  hijriDay: number;
  overrideGregorianIso: string;
  category: MiqaatCategory;
  importance: MiqaatImportance;
  isActive: boolean;
  description: string;
  recommendedAmal: string;
  linkedTasbeehId: string;
  linkedZiyaratSlug: string;
  adminPrepNotes: string;
}

export function CalendarMiqaatsManager({
  initialMiqaats,
  tasbeehOptions,
  ziyaratOptions,
}: Props): React.JSX.Element {
  const router = useRouter();
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const todayMisri = useMemo(() => gregorianToMisri(todayIso), [todayIso]);

  const [items, setItems] = useState<AdminMiqaatItem[]>(initialMiqaats);
  const [viewMode, setViewMode] = useState<ViewMode>('HORIZON_90');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [visibilityFilter, setVisibilityFilter] = useState<'ALL' | 'VISIBLE' | 'HIDDEN' | 'MISSING_DETAILS'>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<number>(0); // 0 = All 12 months in Master view

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminMiqaatItem | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const [form, setForm] = useState<FormState>({
    title: '',
    subtitle: '',
    scheduleType: 'RECURRING',
    hijriYear: todayMisri.year,
    hijriMonth: todayMisri.month,
    hijriDay: todayMisri.day,
    overrideGregorianIso: todayIso,
    category: 'MIQAAT',
    importance: 'SIGNIFICANT',
    isActive: true,
    description: '',
    recommendedAmal: '',
    linkedTasbeehId: '',
    linkedZiyaratSlug: '',
    adminPrepNotes: '',
  });

  const openCreateDrawer = () => {
    setForm({
      title: '',
      subtitle: '',
      scheduleType: 'RECURRING',
      hijriYear: todayMisri.year,
      hijriMonth: todayMisri.month,
      hijriDay: todayMisri.day,
      overrideGregorianIso: todayIso,
      category: 'MIQAAT',
      importance: 'SIGNIFICANT',
      isActive: true,
      description: '',
      recommendedAmal: '',
      linkedTasbeehId: '',
      linkedZiyaratSlug: '',
      adminPrepNotes: '',
    });
    setDrawerOpen(true);
  };

  const openEditDrawer = (item: AdminMiqaatItem) => {
    const scheduleType: FormState['scheduleType'] = item.overrideGregorianIso
      ? 'GREGORIAN_OVERRIDE'
      : item.hijriYear
        ? 'YEAR_SPECIFIC'
        : 'RECURRING';

    setForm({
      id: item.id,
      title: item.title,
      subtitle: item.subtitle ?? '',
      scheduleType,
      hijriYear: item.hijriYear ?? todayMisri.year,
      hijriMonth: item.hijriMonth,
      hijriDay: item.hijriDay,
      overrideGregorianIso: item.overrideGregorianIso ?? item.nextOccurrenceIso,
      category: item.category,
      importance: item.importance,
      isActive: item.isActive,
      description: item.description ?? '',
      recommendedAmal: item.recommendedAmal ?? '',
      linkedTasbeehId: item.linkedTasbeehId ?? '',
      linkedZiyaratSlug: item.linkedZiyaratSlug ?? '',
      adminPrepNotes: item.adminPrepNotes ?? '',
    });
    setDrawerOpen(true);
  };

  const liveConvertedPreview = useMemo(() => {
    try {
      if (form.scheduleType === 'GREGORIAN_OVERRIDE' && form.overrideGregorianIso) {
        const m = gregorianToMisri(form.overrideGregorianIso);
        return `Gregorian ${form.overrideGregorianIso} → ${m.day} ${m.monthName} ${m.year}H`;
      }
      const targetYear =
        form.scheduleType === 'YEAR_SPECIFIC' ? form.hijriYear : todayMisri.year;
      const g = misriToGregorian(targetYear, form.hijriMonth, Math.min(30, Math.max(1, form.hijriDay)));
      const monthLabel = MISRI_MONTHS[form.hijriMonth - 1]?.name ?? '';
      return form.scheduleType === 'RECURRING'
        ? `Repeats every ${form.hijriDay} ${monthLabel} (${targetYear}H falls on ${g.isoDate})`
        : `${form.hijriDay} ${monthLabel} ${targetYear}H → Gregorian ${g.isoDate}`;
    } catch {
      return '';
    }
  }, [form, todayMisri.year]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (viewMode === 'HORIZON_30' && (item.daysUntilNext < 0 || item.daysUntilNext > 30)) {
        return false;
      }
      if (viewMode === 'HORIZON_90' && (item.daysUntilNext < 0 || item.daysUntilNext > 90)) {
        return false;
      }
      if (viewMode === 'HORIZON_365' && (item.daysUntilNext < 0 || item.daysUntilNext > 365)) {
        return false;
      }
      if (viewMode === 'MASTER_12M' && selectedMonth > 0 && item.hijriMonth !== selectedMonth) {
        return false;
      }
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) {
        return false;
      }
      if (visibilityFilter === 'VISIBLE' && !item.isActive) return false;
      if (visibilityFilter === 'HIDDEN' && item.isActive) return false;
      if (
        visibilityFilter === 'MISSING_DETAILS' &&
        Boolean(item.description || item.recommendedAmal)
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.subtitle ?? ''} ${item.adminPrepNotes ?? ''} ${item.description ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (viewMode === 'MASTER_12M') {
      return [...list].sort((a, b) =>
        a.hijriMonth !== b.hijriMonth ? a.hijriMonth - b.hijriMonth : a.hijriDay - b.hijriDay,
      );
    }
    return [...list].sort((a, b) => a.daysUntilNext - b.daysUntilNext);
  }, [items, viewMode, selectedMonth, categoryFilter, visibilityFilter, search]);

  const handleToggleVisibility = async (item: AdminMiqaatItem) => {
    setBusyId(item.id);
    setFeedback(null);
    try {
      const updated = await adminClientRequest<AdminMiqaatItem>(`admin/miqaats/${item.id}`, {
        method: 'PATCH',
        body: { isActive: !item.isActive },
      });
      setItems((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
      setFeedback({
        type: 'success',
        text: `'${updated.title}' is now ${updated.isActive ? 'VISIBLE' : 'HIDDEN'} on user calendars.`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    let hijriMonth = form.hijriMonth;
    let hijriDay = form.hijriDay;
    let hijriYear: number | null = null;
    let overrideGregorianIso: string | null = null;

    if (form.scheduleType === 'GREGORIAN_OVERRIDE') {
      overrideGregorianIso = form.overrideGregorianIso;
      const converted = gregorianToMisri(form.overrideGregorianIso);
      hijriYear = converted.year;
      hijriMonth = converted.month;
      hijriDay = converted.day;
    } else if (form.scheduleType === 'YEAR_SPECIFIC') {
      hijriYear = form.hijriYear;
    }

    const payload: UpsertAdminMiqaatPayload = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || undefined,
      hijriYear,
      hijriMonth,
      hijriDay,
      overrideGregorianIso,
      category: form.category,
      importance: form.importance,
      isActive: form.isActive,
      description: form.description.trim() || undefined,
      recommendedAmal: form.recommendedAmal.trim() || undefined,
      linkedTasbeehId: form.linkedTasbeehId || undefined,
      linkedZiyaratSlug: form.linkedZiyaratSlug || undefined,
      adminPrepNotes: form.adminPrepNotes.trim() || undefined,
    };

    try {
      if (form.id) {
        const updated = await adminClientRequest<AdminMiqaatItem>(`admin/miqaats/${form.id}`, {
          method: 'PATCH',
          body: {
            ...payload,
            subtitle: form.subtitle.trim() || null,
            description: form.description.trim() || null,
            recommendedAmal: form.recommendedAmal.trim() || null,
            linkedTasbeehId: form.linkedTasbeehId || null,
            linkedZiyaratSlug: form.linkedZiyaratSlug || null,
            adminPrepNotes: form.adminPrepNotes.trim() || null,
          },
        });
        setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
        setFeedback({ type: 'success', text: `Updated calendar day '${updated.title}'.` });
      } else {
        const created = await adminClientRequest<AdminMiqaatItem>('admin/miqaats', {
          method: 'POST',
          body: payload,
        });
        setItems((prev) => [created, ...prev]);
        setFeedback({ type: 'success', text: `Added '${created.title}' to Fatemi Calendar.` });
      }
      setDrawerOpen(false);
      router.refresh();
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setConfirmDelete(null);
    setBusyId(target.id);
    try {
      await adminClientRequest(`admin/miqaats/${target.id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((x) => x.id !== target.id));
      setFeedback({ type: 'success', text: `Deleted '${target.title}'.` });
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

      {/* Top Controls Bar */}
      <div
        className="admin-card"
        style={{
          marginBottom: '1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.9rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {(
              [
                { id: 'HORIZON_30', label: 'Next 30 Days' },
                { id: 'HORIZON_90', label: 'Next 90 Days' },
                { id: 'HORIZON_365', label: 'Next 365 Days' },
                { id: 'MASTER_12M', label: '12-Month Fatemi Master' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`admin-btn ${
                  viewMode === tab.id ? 'admin-btn-primary' : 'admin-btn-secondary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button type="button" onClick={openCreateDrawer} className="admin-btn admin-btn-primary">
            ＋ Add Calendar Day / Miqaat
          </button>
        </div>

        {/* Search & Filters */}
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <input
            type="search"
            className="admin-input"
            style={{ flex: '1 1 240px' }}
            placeholder="Search Miqaat title, Urus location, or admin prep notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            aria-label="Filter by category"
            className="admin-select"
            style={{ width: 'auto', minWidth: '150px' }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by visibility or details status"
            className="admin-select"
            style={{ width: 'auto', minWidth: '185px' }}
            value={visibilityFilter}
            onChange={(e) =>
              setVisibilityFilter(e.target.value as typeof visibilityFilter)
            }
          >
            <option value="ALL">All Visibility ({items.length})</option>
            <option value="VISIBLE">Visible on UI Only</option>
            <option value="HIDDEN">Hidden Only</option>
            <option value="MISSING_DETAILS">Missing Public Details</option>
          </select>

          {viewMode === 'MASTER_12M' && (
            <select
              aria-label="Filter by Misri Month"
              className="admin-select"
              style={{ width: 'auto', minWidth: '190px' }}
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
            >
              <option value={0}>All 12 Misri Months</option>
              {MISRI_MONTHS.map((m) => (
                <option key={m.number} value={m.number}>
                  {m.number}. {m.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Table */}
      <section className="admin-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Countdown</th>
                <th>Misri & Gregorian Date</th>
                <th>Occasion & Details Status</th>
                <th>Category / Tier</th>
                <th>Show on UI</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '2.25rem', color: '#64748b' }}>
                    No calendar days match your current filter.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const hasPublicDetails = Boolean(item.description || item.recommendedAmal);
                  const hasAdminNotes = Boolean(item.adminPrepNotes);
                  const isBusy = busyId === item.id;

                  return (
                    <tr key={item.id} style={{ opacity: item.isActive ? 1 : 0.62 }}>
                      <td>
                        <span
                          className={`admin-badge ${
                            item.daysUntilNext < 0
                              ? 'badge-slate'
                              : item.daysUntilNext === 0
                                ? 'badge-green'
                                : item.daysUntilNext <= 14
                                  ? 'badge-amber'
                                  : 'badge-slate'
                          }`}
                        >
                          {item.daysUntilNext < 0
                            ? `${Math.abs(item.daysUntilNext)}d ago`
                            : item.daysUntilNext === 0
                              ? 'TODAY'
                              : `In ${item.daysUntilNext}d`}
                        </span>
                        <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '0.2rem' }}>
                          {item.overrideGregorianIso || item.hijriYear ? 'One-off' : 'Annual'}
                        </div>
                      </td>

                      <td>
                        <div style={{ fontWeight: 800, color: '#1b4d3e', fontSize: '0.88rem' }}>
                          {item.nextOccurrenceHijriFormatted}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                          {item.nextOccurrenceIso}
                        </div>
                      </td>

                      <td style={{ maxWidth: '370px' }}>
                        <div style={{ fontWeight: 800, color: '#0f172a' }}>{item.title}</div>
                        {item.subtitle && (
                          <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '0.15rem' }}>
                            {item.subtitle}
                          </div>
                        )}
                        <div
                          style={{
                            display: 'flex',
                            gap: '0.4rem',
                            flexWrap: 'wrap',
                            marginTop: '0.35rem',
                          }}
                        >
                          {hasPublicDetails ? (
                            <span className="admin-badge badge-green">✓ Public Details Ready</span>
                          ) : (
                            <span className="admin-badge badge-slate">No Public Details</span>
                          )}
                          {hasAdminNotes && (
                            <span className="admin-badge badge-amber">🔒 Prep Note</span>
                          )}
                        </div>
                      </td>

                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'flex-start' }}>
                          <span className="admin-badge badge-cyan">{item.category}</span>
                          <span
                            className={`admin-badge ${
                              item.importance === 'MAJOR' ? 'badge-amber' : 'badge-slate'
                            }`}
                          >
                            {item.importance}
                          </span>
                        </div>
                      </td>

                      <td>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={item.isActive}
                          aria-label={`Show ${item.title} on user calendar`}
                          disabled={isBusy}
                          onClick={() => void handleToggleVisibility(item)}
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
                          onClick={() => openEditDrawer(item)}
                          className="admin-btn admin-btn-secondary"
                          style={{ padding: '0.38rem 0.7rem', marginRight: '0.4rem' }}
                        >
                          Details / Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(item)}
                          className="admin-btn admin-btn-danger"
                          style={{ padding: '0.38rem 0.65rem' }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Slide-Over Editor Drawer */}
      {drawerOpen && (
        <div className="admin-backdrop" role="dialog" aria-modal="true">
          <form onSubmit={handleSaveForm} className="admin-drawer">
            <div className="admin-drawer-header">
              <div>
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                  {form.id ? 'Edit Calendar Day & Details' : 'Add Calendar Day / Miqaat'}
                </h2>
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Configure Misri date, visibility, public Amal details, and private admin notes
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
                <label className="admin-label">Occasion Title *</label>
                <input
                  type="text"
                  required
                  className="admin-input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Milad Mubarak Syedna Mufaddal Saifuddin TUS"
                />
              </div>

              <div>
                <label className="admin-label">Subtitle / Short Context</label>
                <input
                  type="text"
                  className="admin-input"
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  placeholder="e.g. 20th Shawwal al-Mukarram · 53rd Dai al-Mutlaq"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <div>
                  <label className="admin-label">Category</label>
                  <select
                    className="admin-select"
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as MiqaatCategory })
                    }
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="admin-label">Importance Tier</label>
                  <select
                    className="admin-select"
                    value={form.importance}
                    onChange={(e) =>
                      setForm({ ...form, importance: e.target.value as MiqaatImportance })
                    }
                  >
                    {IMPORTANCE_LEVELS.map((imp) => (
                      <option key={imp} value={imp}>
                        {imp}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Recurrence / Date Anchor */}
              <div
                style={{
                  padding: '0.95rem',
                  borderRadius: '11px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                }}
              >
                <label className="admin-label">Date Schedule Rule</label>
                <select
                  className="admin-select"
                  value={form.scheduleType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      scheduleType: e.target.value as FormState['scheduleType'],
                    })
                  }
                >
                  <option value="RECURRING">Annual Recurring Misri Date (Repeats Yearly)</option>
                  <option value="YEAR_SPECIFIC">One-Off Specific Misri Year Only</option>
                  <option value="GREGORIAN_OVERRIDE">Exact Gregorian Date Override (One-Off)</option>
                </select>

                {form.scheduleType === 'GREGORIAN_OVERRIDE' ? (
                  <div style={{ marginTop: '0.75rem' }}>
                    <label className="admin-label">Exact Gregorian Date</label>
                    <input
                      type="date"
                      required
                      className="admin-input"
                      value={form.overrideGregorianIso}
                      onChange={(e) =>
                        setForm({ ...form, overrideGregorianIso: e.target.value })
                      }
                    />
                  </div>
                ) : (
                  <div
                    style={{
                      marginTop: '0.75rem',
                      display: 'grid',
                      gridTemplateColumns:
                        form.scheduleType === 'YEAR_SPECIFIC' ? '1.3fr 0.8fr 0.9fr' : '1.5fr 0.8fr',
                      gap: '0.65rem',
                    }}
                  >
                    <div>
                      <label className="admin-label">Misri Month</label>
                      <select
                        className="admin-select"
                        value={form.hijriMonth}
                        onChange={(e) => setForm({ ...form, hijriMonth: Number(e.target.value) })}
                      >
                        {MISRI_MONTHS.map((m) => (
                          <option key={m.number} value={m.number}>
                            {m.number}. {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="admin-label">Misri Day (1–30)</label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        required
                        className="admin-input"
                        value={form.hijriDay}
                        onChange={(e) => setForm({ ...form, hijriDay: Number(e.target.value) })}
                      />
                    </div>
                    {form.scheduleType === 'YEAR_SPECIFIC' && (
                      <div>
                        <label className="admin-label">Hijri Year</label>
                        <input
                          type="number"
                          min={1400}
                          max={1550}
                          required
                          className="admin-input"
                          value={form.hijriYear}
                          onChange={(e) =>
                            setForm({ ...form, hijriYear: Number(e.target.value) })
                          }
                        />
                      </div>
                    )}
                  </div>
                )}

                {liveConvertedPreview && (
                  <div
                    style={{
                      marginTop: '0.6rem',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      color: '#1b4d3e',
                    }}
                  >
                    📅 {liveConvertedPreview}
                  </div>
                )}
              </div>

              {/* Public User-Facing Details */}
              <div
                style={{
                  padding: '1rem',
                  borderRadius: '11px',
                  backgroundColor: '#f0fdf4',
                  border: '1.5px solid #bbf7d0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.9rem', color: '#166534' }}>
                    🌍 Public Details (Shown to Users on Mobile & Web)
                  </span>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.8rem', fontWeight: 700 }}>
                    <span>Visible on UI</span>
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    />
                  </label>
                </div>

                <div>
                  <label className="admin-label">Historical Significance & Description</label>
                  <textarea
                    className="admin-textarea"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Explain the significance, history, or community observance details shown when a user taps this calendar day..."
                  />
                </div>

                <div>
                  <label className="admin-label">Recommended Amal / Wazaif Guidance</label>
                  <textarea
                    className="admin-textarea"
                    style={{ minHeight: '66px' }}
                    value={form.recommendedAmal}
                    onChange={(e) => setForm({ ...form, recommendedAmal: e.target.value })}
                    placeholder="e.g. Recite Surah Yasin, 100x Salawat, or special Miqaat dua..."
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label className="admin-label">Linked Tasbeeh Shortcut</label>
                    <select
                      className="admin-select"
                      value={form.linkedTasbeehId}
                      onChange={(e) => setForm({ ...form, linkedTasbeehId: e.target.value })}
                    >
                      <option value="">— None —</option>
                      {tasbeehOptions.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title} ({t.recommendedCount}×)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="admin-label">Linked Ziyarat Shrine</label>
                    <select
                      className="admin-select"
                      value={form.linkedZiyaratSlug}
                      onChange={(e) => setForm({ ...form, linkedZiyaratSlug: e.target.value })}
                    >
                      <option value="">— None —</option>
                      {ziyaratOptions.map((z) => (
                        <option key={z.slug} value={z.slug}>
                          {z.name} ({z.city})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Private Admin-Only Prep Notes */}
              <div
                style={{
                  padding: '1rem',
                  borderRadius: '11px',
                  backgroundColor: '#fffbeb',
                  border: '1.5px solid #fde68a',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <label className="admin-label" style={{ color: '#92400e', margin: 0 }}>
                    🔒 Internal Admin Prep Notes
                  </label>
                  <span className="admin-badge badge-amber">ADMIN-ONLY · NEVER EXPOSED TO USERS</span>
                </div>
                <textarea
                  className="admin-textarea"
                  value={form.adminPrepNotes}
                  onChange={(e) => setForm({ ...form, adminPrepNotes: e.target.value })}
                  placeholder="Private operational reminders for yourself/team (e.g. 'Feature Ya Husain tasbeeh 3 days prior', 'Verify Waaz timing')..."
                />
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
                {saving ? 'Saving...' : form.id ? 'Save Changes' : 'Create Calendar Entry'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {confirmDelete && (
        <div className="admin-backdrop admin-modal-center" role="dialog" aria-modal="true">
          <div className="admin-dialog">
            <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.15rem', fontWeight: 800 }}>
              Delete “{confirmDelete.title}”?
            </h3>
            <p style={{ margin: '0 0 1.25rem', fontSize: '0.9rem', color: '#475569', lineHeight: 1.5 }}>
              This permanently deletes the calendar entry. If you only want to suppress it
              temporarily while keeping its notes, toggle <strong>Show on UI</strong> off instead.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-danger"
                onClick={() => void handleConfirmDelete()}
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
