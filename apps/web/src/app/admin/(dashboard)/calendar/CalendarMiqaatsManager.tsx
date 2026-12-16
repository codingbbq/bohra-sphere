'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Lock,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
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
import { cn } from '../../../../lib/cn';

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
  const [visibilityFilter, setVisibilityFilter] = useState<
    'ALL' | 'VISIBLE' | 'HIDDEN' | 'MISSING_DETAILS'
  >('ALL');
  const [selectedMonth, setSelectedMonth] = useState<number>(0);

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
        return `Gregorian ${form.overrideGregorianIso} -> ${m.day} ${m.monthName} ${m.year}H`;
      }
      const targetYear =
        form.scheduleType === 'YEAR_SPECIFIC' ? form.hijriYear : todayMisri.year;
      const g = misriToGregorian(
        targetYear,
        form.hijriMonth,
        Math.min(30, Math.max(1, form.hijriDay)),
      );
      const monthLabel = MISRI_MONTHS[form.hijriMonth - 1]?.name ?? '';
      return form.scheduleType === 'RECURRING'
        ? `Repeats every ${form.hijriDay} ${monthLabel} (${targetYear}H falls on ${g.isoDate})`
        : `${form.hijriDay} ${monthLabel} ${targetYear}H -> Gregorian ${g.isoDate}`;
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
        text: `'${updated.title}' is now ${updated.isActive ? 'visible' : 'hidden'} on user calendars.`,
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

      {/* Controls Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-hairline bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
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
                className={cn(
                  'min-h-touch rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
                  viewMode === tab.id
                    ? 'bg-brand text-white'
                    : 'border border-hairline bg-surface text-muted hover:text-ink',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={openCreateDrawer}
            className="inline-flex min-h-touch items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            <Plus size={18} className="text-white" />
            <span>Add Calendar Day</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-60 flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              type="search"
              className="min-h-touch w-full rounded-lg border border-hairline bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
              placeholder="Search Miqaat title, Urus location, or prep notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter by category"
            className="min-h-touch rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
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
            className="min-h-touch rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
            value={visibilityFilter}
            onChange={(e) => setVisibilityFilter(e.target.value as typeof visibilityFilter)}
          >
            <option value="ALL">All Visibility ({items.length})</option>
            <option value="VISIBLE">Visible on UI Only</option>
            <option value="HIDDEN">Hidden Only</option>
            <option value="MISSING_DETAILS">Missing Public Details</option>
          </select>

          {viewMode === 'MASTER_12M' && (
            <select
              aria-label="Filter by Misri Month"
              className="min-h-touch rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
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
      <section className="overflow-hidden rounded-xl border border-hairline bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-hairline bg-canvas text-xs font-medium uppercase tracking-wider text-muted">
                <th className="px-4 py-3">Countdown</th>
                <th className="px-4 py-3">Misri & Gregorian Date</th>
                <th className="px-4 py-3">Occasion & Details</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Show on UI</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-muted">
                    No calendar days match your current filter.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const hasPublicDetails = Boolean(item.description || item.recommendedAmal);
                  const hasAdminNotes = Boolean(item.adminPrepNotes);
                  const isBusy = busyId === item.id;

                  return (
                    <tr
                      key={item.id}
                      className={cn('hover:bg-canvas/60', !item.isActive && 'opacity-60')}
                    >
                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={cn(
                            'inline-block rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums',
                            item.daysUntilNext === 0
                              ? 'bg-emerald-50 text-emerald-800'
                              : item.daysUntilNext > 0 && item.daysUntilNext <= 14
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-slate-100 text-slate-700',
                          )}
                        >
                          {item.daysUntilNext < 0
                            ? `${Math.abs(item.daysUntilNext)}d ago`
                            : item.daysUntilNext === 0
                              ? 'Today'
                              : `In ${item.daysUntilNext}d`}
                        </span>
                        <div className="mt-1 text-xs text-muted">
                          {item.overrideGregorianIso || item.hijriYear ? 'One-off' : 'Annual'}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top tabular-nums">
                        <div className="font-medium text-ink">
                          {item.nextOccurrenceHijriFormatted}
                        </div>
                        <div className="mt-0.5 text-xs text-muted">
                          {item.nextOccurrenceIso}
                        </div>
                      </td>

                      <td className="max-w-sm px-4 py-3.5 align-top">
                        <div className="font-medium text-ink">{item.title}</div>
                        {item.subtitle && (
                          <div className="mt-0.5 text-xs text-muted">{item.subtitle}</div>
                        )}
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 text-xs font-medium',
                              hasPublicDetails
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-slate-100 text-slate-700',
                            )}
                          >
                            {hasPublicDetails ? 'Public Details Ready' : 'No Public Details'}
                          </span>
                          {hasAdminNotes && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                              <Lock size={12} />
                              <span>Prep Note</span>
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="flex flex-col items-start gap-1">
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            {item.category}
                          </span>
                          <span className="text-xs text-muted">{item.importance}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={item.isActive}
                          aria-label={`Show ${item.title} on user calendar`}
                          disabled={isBusy}
                          onClick={() => void handleToggleVisibility(item)}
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
                            onClick={() => openEditDrawer(item)}
                            className="min-h-touch rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-canvas"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${item.title}`}
                            onClick={() => setConfirmDelete(item)}
                            className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-lg border border-red-200 bg-red-50 p-2 text-red-700 hover:bg-red-100"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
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
        <div
          className="fixed inset-0 z-50 flex justify-end bg-ink/40"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveForm}
            className="flex h-screen w-full max-w-2xl flex-col border-l border-hairline bg-surface"
          >
            <div className="flex items-center justify-between gap-4 border-b border-hairline px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-ink">
                  {form.id ? 'Edit Calendar Day & Details' : 'Add Calendar Day / Miqaat'}
                </h2>
                <p className="text-xs text-muted">
                  Configure Misri date, visibility, public Amal details, and private admin notes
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
                  Occasion Title *
                </label>
                <input
                  type="text"
                  required
                  className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Milad Mubarak Syedna Mufaddal Saifuddin TUS"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                  Subtitle / Short Context
                </label>
                <input
                  type="text"
                  className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  placeholder="e.g. 20th Shawwal al-Mukarram · 53rd Dai al-Mutlaq"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                    Category
                  </label>
                  <select
                    className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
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
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                    Importance Tier
                  </label>
                  <select
                    className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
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

              {/* Date Anchor */}
              <div className="rounded-xl border border-hairline bg-canvas p-4">
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                  Date Schedule Rule
                </label>
                <select
                  className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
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
                  <div className="mt-3">
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                      Exact Gregorian Date
                    </label>
                    <input
                      type="date"
                      required
                      className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink tabular-nums focus:border-brand focus:outline-none"
                      value={form.overrideGregorianIso}
                      onChange={(e) =>
                        setForm({ ...form, overrideGregorianIso: e.target.value })
                      }
                    />
                  </div>
                ) : (
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className={form.scheduleType === 'YEAR_SPECIFIC' ? '' : 'sm:col-span-2'}>
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                        Misri Month
                      </label>
                      <select
                        className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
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
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                        Misri Day (1-30)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        required
                        className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink tabular-nums focus:border-brand focus:outline-none"
                        value={form.hijriDay}
                        onChange={(e) => setForm({ ...form, hijriDay: Number(e.target.value) })}
                      />
                    </div>
                    {form.scheduleType === 'YEAR_SPECIFIC' && (
                      <div>
                        <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                          Hijri Year
                        </label>
                        <input
                          type="number"
                          min={1400}
                          max={1550}
                          required
                          className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink tabular-nums focus:border-brand focus:outline-none"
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
                  <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-ink tabular-nums">
                    <Calendar size={14} className="text-slate-500" />
                    <span>{liveConvertedPreview}</span>
                  </div>
                )}
              </div>

              {/* Public Details */}
              <div className="flex flex-col gap-3.5 rounded-xl border border-hairline bg-surface p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium uppercase tracking-wider text-ink">
                    Public Details (Visible to Users)
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="h-4 w-4 rounded border-hairline text-brand"
                    />
                    <span>Visible on UI</span>
                  </label>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                    Historical Significance & Description
                  </label>
                  <textarea
                    rows={3}
                    className="w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Explain the significance or community observance details..."
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                    Recommended Amal / Wazaif Guidance
                  </label>
                  <textarea
                    rows={2}
                    className="w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    value={form.recommendedAmal}
                    onChange={(e) => setForm({ ...form, recommendedAmal: e.target.value })}
                    placeholder="e.g. Recite Surah Yasin, 100x Salawat, or special Miqaat dua..."
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                      Linked Tasbeeh
                    </label>
                    <select
                      className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      value={form.linkedTasbeehId}
                      onChange={(e) => setForm({ ...form, linkedTasbeehId: e.target.value })}
                    >
                      <option value="">None</option>
                      {tasbeehOptions.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title} ({t.recommendedCount}x)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                      Linked Ziyarat Shrine
                    </label>
                    <select
                      className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      value={form.linkedZiyaratSlug}
                      onChange={(e) => setForm({ ...form, linkedZiyaratSlug: e.target.value })}
                    >
                      <option value="">None</option>
                      {ziyaratOptions.map((z) => (
                        <option key={z.slug} value={z.slug}>
                          {z.name} ({z.city})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Private Admin Notes */}
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-amber-900">
                    <Lock size={14} />
                    <span>Internal Admin Prep Notes</span>
                  </label>
                  <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium text-amber-800">
                    Admin-Only · Never Exposed
                  </span>
                </div>
                <textarea
                  rows={3}
                  className="w-full rounded-lg border border-amber-200 bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                  value={form.adminPrepNotes}
                  onChange={(e) => setForm({ ...form, adminPrepNotes: e.target.value })}
                  placeholder="Private operational reminders for yourself/team..."
                />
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
                {saving ? 'Saving...' : form.id ? 'Save Changes' : 'Create Calendar Entry'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-5"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-hairline bg-surface p-6">
            <h3 className="text-lg font-semibold tracking-tight text-ink">
              Delete “{confirmDelete.title}”?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              This permanently deletes the calendar entry. If you only want to suppress it
              temporarily while keeping its notes, toggle Show on UI off instead.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                className="min-h-touch rounded-lg border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-canvas"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="min-h-touch rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-800 hover:bg-red-100"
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
