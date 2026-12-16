'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  MapPin,
  Moon,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  AdminZiyaratSiteItem,
  MISRI_MONTHS,
  UpsertAdminZiyaratSitePayload,
  ZIYARAT_REGIONS,
  ZiyaratRegion,
} from '@bohra-sphere/shared-types';
import { adminClientRequest } from '../../../../lib/admin-client';
import { cn } from '../../../../lib/cn';
import { OsmLocationPicker } from './OsmLocationPicker';

interface Props {
  initialSites: AdminZiyaratSiteItem[];
}

interface SiteFormState {
  id?: string;
  name: string;
  subtitle: string;
  personalitiesText: string;
  region: Exclude<ZiyaratRegion, 'ALL'>;
  city: string;
  stateOrProvince: string;
  country: string;
  latitude: number;
  longitude: number;
  geofenceRadiusMeters: number;
  urusHijriMonth: number;
  urusHijriDay: number;
  urusTitle: string;
  syncUrusToCalendar: boolean;
  heroImagesText: string;
  accentColor: string;
  architecturalNote: string;
  history: string;
  didYouKnowText: string;
  amenitiesText: string;
  visitingHours: string;
  noorPointsReward: number;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
}

const DEFAULT_FORM: SiteFormState = {
  name: '',
  subtitle: '',
  personalitiesText: '',
  region: 'MUMBAI',
  city: 'Mumbai',
  stateOrProvince: 'Maharashtra',
  country: 'India',
  latitude: 18.9589,
  longitude: 72.8318,
  geofenceRadiusMeters: 200,
  urusHijriMonth: 3,
  urusHijriDay: 16,
  urusTitle: '',
  syncUrusToCalendar: true,
  heroImagesText: '',
  accentColor: '#1b4d3e',
  architecturalNote: '',
  history: '',
  didYouKnowText: '',
  amenitiesText: 'Masjid, Wuzu Khana, Mawaid',
  visitingHours: 'Open daily · 6:00 AM - 10:00 PM',
  noorPointsReward: 50,
  isFeatured: false,
  isActive: true,
  sortOrder: 20,
};

export function ZiyaratSitesManager({ initialSites }: Props): React.JSX.Element {
  const router = useRouter();
  const [sites, setSites] = useState<AdminZiyaratSiteItem[]>(initialSites);
  const [regionFilter, setRegionFilter] = useState<ZiyaratRegion>('ALL');
  const [search, setSearch] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<'ALL' | 'ACTIVE' | 'ARCHIVED'>('ALL');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState<SiteFormState>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminZiyaratSiteItem | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const filteredSites = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sites.filter((s) => {
      if (regionFilter !== 'ALL' && s.region !== regionFilter) return false;
      if (visibilityFilter === 'ACTIVE' && !s.isActive) return false;
      if (visibilityFilter === 'ARCHIVED' && s.isActive) return false;
      if (q) {
        const hay = `${s.name} ${s.subtitle} ${s.city} ${s.country} ${s.personalities.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sites, regionFilter, visibilityFilter, search]);

  const openCreate = () => {
    setForm({ ...DEFAULT_FORM, sortOrder: sites.length + 1 });
    setDrawerOpen(true);
  };

  const openEdit = (site: AdminZiyaratSiteItem) => {
    setForm({
      id: site.id,
      name: site.name,
      subtitle: site.subtitle,
      personalitiesText: site.personalities.join('\n'),
      region: site.region,
      city: site.city,
      stateOrProvince: site.stateOrProvince,
      country: site.country,
      latitude: site.latitude,
      longitude: site.longitude,
      geofenceRadiusMeters: site.geofenceRadiusMeters ?? 200,
      urusHijriMonth: site.urusHijriMonth,
      urusHijriDay: site.urusHijriDay,
      urusTitle: site.urusTitle,
      syncUrusToCalendar: site.syncUrusToCalendar ?? true,
      heroImagesText: site.heroImages.join('\n'),
      accentColor: site.accentColor || '#1b4d3e',
      architecturalNote: site.architecturalNote,
      history: site.history,
      didYouKnowText: site.didYouKnow.join('\n'),
      amenitiesText: site.amenities.join(', '),
      visitingHours: site.visitingHours,
      noorPointsReward: site.noorPointsReward,
      isFeatured: Boolean(site.isFeatured),
      isActive: site.isActive,
      sortOrder: site.sortOrder,
    });
    setDrawerOpen(true);
  };

  const handleQuickPatch = async (
    site: AdminZiyaratSiteItem,
    patch: { isActive?: boolean; isFeatured?: boolean },
  ) => {
    setBusyId(site.id);
    setFeedback(null);
    try {
      const updated = await adminClientRequest<AdminZiyaratSiteItem>(
        `admin/ziyarat-sites/${site.id}`,
        {
          method: 'PATCH',
          body: patch,
        },
      );
      setSites((prev) => prev.map((s) => (s.id === site.id ? updated : s)));
      setFeedback({
        type: 'success',
        text: `Updated '${updated.name}' (${updated.isActive ? 'Visible' : 'Archived'}).`,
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

    const payload: UpsertAdminZiyaratSitePayload = {
      name: form.name.trim(),
      subtitle: form.subtitle.trim(),
      personalities: form.personalitiesText
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean),
      region: form.region,
      city: form.city.trim(),
      stateOrProvince: form.stateOrProvince.trim(),
      country: form.country.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      geofenceRadiusMeters: Number(form.geofenceRadiusMeters),
      urusHijriMonth: Number(form.urusHijriMonth),
      urusHijriDay: Number(form.urusHijriDay),
      urusTitle: form.urusTitle.trim(),
      syncUrusToCalendar: form.syncUrusToCalendar,
      heroImages: form.heroImagesText
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean),
      accentColor: form.accentColor.trim() || '#1b4d3e',
      architecturalNote: form.architecturalNote.trim(),
      history: form.history.trim(),
      didYouKnow: form.didYouKnowText
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean),
      amenities: form.amenitiesText
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
      visitingHours: form.visitingHours.trim(),
      noorPointsReward: Number(form.noorPointsReward),
      isFeatured: form.isFeatured,
      isActive: form.isActive,
      sortOrder: Number(form.sortOrder),
    };

    try {
      if (form.id) {
        const updated = await adminClientRequest<AdminZiyaratSiteItem>(
          `admin/ziyarat-sites/${form.id}`,
          {
            method: 'PATCH',
            body: payload,
          },
        );
        setSites((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        setFeedback({ type: 'success', text: `Saved Ziyarat site '${updated.name}'.` });
      } else {
        const created = await adminClientRequest<AdminZiyaratSiteItem>('admin/ziyarat-sites', {
          method: 'POST',
          body: payload,
        });
        setSites((prev) => [...prev, created]);
        setFeedback({ type: 'success', text: `Added '${created.name}' to Ziyarat Directory.` });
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
      await adminClientRequest(`admin/ziyarat-sites/${target.id}`, { method: 'DELETE' });
      setSites((prev) => prev.filter((s) => s.id !== target.id));
      setFeedback({ type: 'success', text: `Deleted Ziyarat site '${target.name}'.` });
      router.refresh();
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setBusyId(null);
    }
  };

  const previewUrls = useMemo(
    () =>
      form.heroImagesText
        .split('\n')
        .map((u) => u.trim())
        .filter((u) => u.startsWith('http://') || u.startsWith('https://')),
    [form.heroImagesText],
  );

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

      {/* Region Filter Chips & Search */}
      <div className="flex flex-col gap-3 rounded-xl border border-hairline bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {ZIYARAT_REGIONS.map((reg) => (
              <button
                key={reg.key}
                type="button"
                onClick={() => setRegionFilter(reg.key)}
                className={cn(
                  'min-h-touch rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
                  regionFilter === reg.key
                    ? 'bg-brand text-white'
                    : 'border border-hairline bg-surface text-muted hover:text-ink',
                )}
              >
                {reg.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex min-h-touch items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            <Plus size={18} className="text-white" />
            <span>Add Ziyarat Mazar</span>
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
              placeholder="Search shrine name, personality, or city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter by visibility"
            className="min-h-touch rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
            value={visibilityFilter}
            onChange={(e) =>
              setVisibilityFilter(e.target.value as 'ALL' | 'ACTIVE' | 'ARCHIVED')
            }
          >
            <option value="ALL">All Sites ({sites.length})</option>
            <option value="ACTIVE">Active / Visible Only</option>
            <option value="ARCHIVED">Hidden / Archived Only</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <section className="overflow-hidden rounded-xl border border-hairline bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-hairline bg-canvas text-xs font-medium uppercase tracking-wider text-muted">
                <th className="px-4 py-3">Mazar & Subtitle</th>
                <th className="px-4 py-3">Location & Geofence</th>
                <th className="px-4 py-3">Urus & Reward</th>
                <th className="px-4 py-3">Stamps</th>
                <th className="px-4 py-3">Featured</th>
                <th className="px-4 py-3">Visible</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filteredSites.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-muted">
                    No Ziyarat shrines match your filter.
                  </td>
                </tr>
              ) : (
                filteredSites.map((site) => {
                  const isBusy = busyId === site.id;
                  const urusMonth = MISRI_MONTHS[site.urusHijriMonth - 1]?.shortName ?? '';

                  return (
                    <tr
                      key={site.id}
                      className={cn('hover:bg-canvas/60', !site.isActive && 'opacity-60')}
                    >
                      <td className="max-w-xs px-4 py-3.5 align-top">
                        <div className="font-medium text-ink">{site.name}</div>
                        <div className="mt-0.5 text-xs text-muted">{site.subtitle}</div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="font-medium text-ink">
                          {site.city}, {site.country}
                        </div>
                        <div className="mt-0.5 text-xs text-muted tabular-nums">
                          {site.region} · {site.geofenceRadiusMeters}m radius
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top tabular-nums">
                        <div className="font-medium text-ink">
                          {site.urusHijriDay} {urusMonth}
                        </div>
                        <div className="mt-0.5 text-xs text-muted">
                          +{site.noorPointsReward} NP (2x Urus)
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium tabular-nums text-slate-700">
                          {site.visitCount} visit{site.visitCount === 1 ? '' : 's'}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={Boolean(site.isFeatured)}
                          aria-label={`Feature ${site.name}`}
                          disabled={isBusy}
                          onClick={() =>
                            void handleQuickPatch(site, { isFeatured: !site.isFeatured })
                          }
                          className={cn(
                            'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors disabled:opacity-50',
                            site.isFeatured ? 'bg-brand' : 'bg-slate-300',
                          )}
                        >
                          <span
                            className={cn(
                              'h-5 w-5 rounded-full bg-surface transition-transform',
                              site.isFeatured ? 'translate-x-5' : 'translate-x-0',
                            )}
                          />
                        </button>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={site.isActive}
                          aria-label={`Show ${site.name} in Ziyarat Explorer`}
                          disabled={isBusy}
                          onClick={() =>
                            void handleQuickPatch(site, { isActive: !site.isActive })
                          }
                          className={cn(
                            'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors disabled:opacity-50',
                            site.isActive ? 'bg-brand' : 'bg-slate-300',
                          )}
                        >
                          <span
                            className={cn(
                              'h-5 w-5 rounded-full bg-surface transition-transform',
                              site.isActive ? 'translate-x-5' : 'translate-x-0',
                            )}
                          />
                        </button>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-right align-top">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(site)}
                            className="min-h-touch rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-canvas"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${site.name}`}
                            disabled={site.visitCount > 0}
                            title={
                              site.visitCount > 0
                                ? 'Pilgrim stamps exist — toggle Visible OFF to archive safely'
                                : 'Permanently delete unvisited site'
                            }
                            onClick={() => setConfirmDelete(site)}
                            className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-lg border border-red-200 bg-red-50 p-2 text-red-700 hover:bg-red-100 disabled:opacity-40"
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

      {/* Slide-Over Rich Ziyarat Editor Drawer */}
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
                  {form.id ? `Edit ${form.name}` : 'Add New Ziyarat Shrine'}
                </h2>
                <p className="text-xs text-muted">
                  Configure GPS pin, check-in geofence, Urus calendar sync, and history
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                    Mazar / Shrine Name *
                  </label>
                  <input
                    type="text"
                    required
                    className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Raudat Tahera"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                    Subtitle *
                  </label>
                  <input
                    type="text"
                    required
                    className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    value={form.subtitle}
                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                    placeholder="e.g. 51st & 52nd al-Dai al-Mutlaq"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                  Madfun Personalities (one per line) *
                </label>
                <textarea
                  required
                  rows={2}
                  className="w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                  value={form.personalitiesText}
                  onChange={(e) => setForm({ ...form, personalitiesText: e.target.value })}
                  placeholder={'Syedna Taher Saifuddin RA\nSyedna Mohammed Burhanuddin RA'}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                    Region
                  </label>
                  <select
                    className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    value={form.region}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        region: e.target.value as Exclude<ZiyaratRegion, 'ALL'>,
                      })
                    }
                  >
                    {ZIYARAT_REGIONS.filter((r) => r.key !== 'ALL').map((r) => (
                      <option key={r.key} value={r.key}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    value={form.stateOrProvince}
                    onChange={(e) => setForm({ ...form, stateOrProvince: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                    Country *
                  </label>
                  <input
                    type="text"
                    required
                    className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                  />
                </div>
              </div>

              {/* Interactive OpenStreetMap & Geofence Section */}
              <div className="rounded-xl border border-hairline bg-canvas p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-ink">
                  <MapPin size={16} className="text-slate-500" />
                  <span>Interactive Map Pin & Geofence Radius</span>
                </div>
                <OsmLocationPicker
                  latitude={form.latitude}
                  longitude={form.longitude}
                  geofenceRadiusMeters={form.geofenceRadiusMeters}
                  onChangeCoordinates={(lat, lng) =>
                    setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
                  }
                />
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                      Latitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink tabular-nums focus:border-brand focus:outline-none"
                      value={form.latitude}
                      onChange={(e) =>
                        setForm({ ...form, latitude: parseFloat(e.target.value) || 0 })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                      Longitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink tabular-nums focus:border-brand focus:outline-none"
                      value={form.longitude}
                      onChange={(e) =>
                        setForm({ ...form, longitude: parseFloat(e.target.value) || 0 })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                      Geofence (m)
                    </label>
                    <input
                      type="number"
                      min={25}
                      max={5000}
                      required
                      className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink tabular-nums focus:border-brand focus:outline-none"
                      value={form.geofenceRadiusMeters}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          geofenceRadiusMeters: parseInt(e.target.value, 10) || 200,
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Urus & Calendar Sync */}
              <div className="rounded-xl border border-hairline bg-surface p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink">
                    <Moon size={16} className="text-slate-500" />
                    <span>Annual Urus Mubarak & Calendar Sync</span>
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={form.syncUrusToCalendar}
                      onChange={(e) =>
                        setForm({ ...form, syncUrusToCalendar: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-hairline text-brand"
                    />
                    <span>Auto-sync Urus to Calendar</span>
                  </label>
                </div>

                <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                      Urus Misri Month
                    </label>
                    <select
                      className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      value={form.urusHijriMonth}
                      onChange={(e) =>
                        setForm({ ...form, urusHijriMonth: Number(e.target.value) })
                      }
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
                      Urus Day
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      required
                      className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink tabular-nums focus:border-brand focus:outline-none"
                      value={form.urusHijriDay}
                      onChange={(e) =>
                        setForm({ ...form, urusHijriDay: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                      Base Reward (NP)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={1000}
                      required
                      className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink tabular-nums focus:border-brand focus:outline-none"
                      value={form.noorPointsReward}
                      onChange={(e) =>
                        setForm({ ...form, noorPointsReward: Number(e.target.value) })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                    Urus Occasion Title *
                  </label>
                  <input
                    type="text"
                    required
                    className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    value={form.urusTitle}
                    onChange={(e) => setForm({ ...form, urusTitle: e.target.value })}
                    placeholder="e.g. Urus Mubarak Syedna Mohammed Burhanuddin RA"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                  Architectural Note *
                </label>
                <textarea
                  required
                  rows={2}
                  className="w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                  value={form.architecturalNote}
                  onChange={(e) => setForm({ ...form, architecturalNote: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                  Historical Narrative *
                </label>
                <textarea
                  required
                  rows={3}
                  className="w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                  value={form.history}
                  onChange={(e) => setForm({ ...form, history: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                    Visiting Hours *
                  </label>
                  <input
                    type="text"
                    required
                    className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    value={form.visitingHours}
                    onChange={(e) => setForm({ ...form, visitingHours: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                    Amenities (comma-separated)
                  </label>
                  <input
                    type="text"
                    className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    value={form.amenitiesText}
                    onChange={(e) => setForm({ ...form, amenitiesText: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                  Hero Photo URLs (one URL per line)
                </label>
                <textarea
                  rows={2}
                  className="w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                  value={form.heroImagesText}
                  onChange={(e) => setForm({ ...form, heroImagesText: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                />
                {previewUrls.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {previewUrls.map((url, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={i}
                        src={url}
                        alt={`Preview ${i + 1}`}
                        className="h-14 w-20 rounded-lg border border-hairline object-cover"
                      />
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                  “Did You Know?” Facts (one per line)
                </label>
                <textarea
                  rows={2}
                  className="w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                  value={form.didYouKnowText}
                  onChange={(e) => setForm({ ...form, didYouKnowText: e.target.value })}
                />
              </div>

              <div className="flex items-center gap-6">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="h-4 w-4 rounded border-hairline text-brand"
                  />
                  <span>Visible in App</span>
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                    className="h-4 w-4 rounded border-hairline text-brand"
                  />
                  <span>Featured Shrine</span>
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
                {saving ? 'Saving...' : form.id ? 'Save Ziyarat Site' : 'Create Ziyarat Site'}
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
              Delete “{confirmDelete.name}”?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              This site currently has 0 logged pilgrim visits and can be deleted permanently.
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
                Delete Site
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
