'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AdminZiyaratSiteItem,
  MISRI_MONTHS,
  UpsertAdminZiyaratSitePayload,
  ZIYARAT_REGIONS,
  ZiyaratRegion,
} from '@bohra-sphere/shared-types';
import { adminClientRequest } from '../../../../lib/admin-client';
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
  visitingHours: 'Open daily · 6:00 AM – 10:00 PM',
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

      {/* Region Tabs & Filter Bar */}
      <div className="admin-card" style={{ marginBottom: '1.25rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
            marginBottom: '0.85rem',
          }}
        >
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {ZIYARAT_REGIONS.map((reg) => (
              <button
                key={reg.key}
                type="button"
                onClick={() => setRegionFilter(reg.key)}
                className={`admin-btn ${
                  regionFilter === reg.key ? 'admin-btn-primary' : 'admin-btn-secondary'
                }`}
                style={{ padding: '0.42rem 0.8rem', fontSize: '0.82rem' }}
              >
                <span>{reg.icon}</span>
                <span>{reg.label}</span>
              </button>
            ))}
          </div>

          <button type="button" onClick={openCreate} className="admin-btn admin-btn-primary">
            ＋ Add Ziyarat Mazar
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <input
            type="search"
            className="admin-input"
            style={{ flex: '1 1 260px' }}
            placeholder="Search shrine name, Dai / Wali personality, or city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            aria-label="Filter by visibility"
            className="admin-select"
            style={{ width: 'auto', minWidth: '175px' }}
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

      {/* Ziyarat Table */}
      <section className="admin-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Mazar & Personalities</th>
                <th>Location & Geofence</th>
                <th>Urus Date & Reward</th>
                <th>Pilgrim Stamps</th>
                <th>Featured</th>
                <th>Visible</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredSites.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2.25rem', color: '#64748b' }}>
                    No Ziyarat shrines match your filter.
                  </td>
                </tr>
              ) : (
                filteredSites.map((site) => {
                  const isBusy = busyId === site.id;
                  const urusMonth = MISRI_MONTHS[site.urusHijriMonth - 1]?.shortName ?? '';

                  return (
                    <tr key={site.id} style={{ opacity: site.isActive ? 1 : 0.6 }}>
                      <td style={{ maxWidth: '300px' }}>
                        <div style={{ fontWeight: 800, color: '#0f172a' }}>{site.name}</div>
                        <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '0.12rem' }}>
                          {site.subtitle}
                        </div>
                      </td>

                      <td>
                        <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>
                          {site.city}, {site.country}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          {site.region} · {site.geofenceRadiusMeters}m radius
                        </div>
                      </td>

                      <td>
                        <div style={{ fontWeight: 700, color: '#1b4d3e', fontSize: '0.85rem' }}>
                          {site.urusHijriDay} {urusMonth}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: '#b45309', fontWeight: 700 }}>
                          ✨ +{site.noorPointsReward} NP (2× on Urus)
                        </div>
                      </td>

                      <td>
                        <span className="admin-badge badge-slate">
                          {site.visitCount} visit{site.visitCount === 1 ? '' : 's'}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={Boolean(site.isFeatured)}
                          aria-label={`Feature ${site.name}`}
                          disabled={isBusy}
                          onClick={() =>
                            void handleQuickPatch(site, { isFeatured: !site.isFeatured })
                          }
                          className={`admin-switch ${
                            site.isFeatured ? 'admin-switch-on' : 'admin-switch-off'
                          }`}
                        >
                          <span className="admin-switch-knob" />
                        </button>
                      </td>

                      <td>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={site.isActive}
                          aria-label={`Show ${site.name} in Ziyarat Explorer`}
                          disabled={isBusy}
                          onClick={() =>
                            void handleQuickPatch(site, { isActive: !site.isActive })
                          }
                          className={`admin-switch ${
                            site.isActive ? 'admin-switch-on' : 'admin-switch-off'
                          }`}
                        >
                          <span className="admin-switch-knob" />
                        </button>
                      </td>

                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          onClick={() => openEdit(site)}
                          className="admin-btn admin-btn-secondary"
                          style={{ padding: '0.38rem 0.7rem', marginRight: '0.4rem' }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={site.visitCount > 0}
                          title={
                            site.visitCount > 0
                              ? 'Pilgrim stamps exist — toggle Visible OFF to archive safely without breaking user Passports'
                              : 'Permanently delete unvisited site'
                          }
                          onClick={() => setConfirmDelete(site)}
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

      {/* Slide-Over Rich Ziyarat Editor Drawer */}
      {drawerOpen && (
        <div className="admin-backdrop" role="dialog" aria-modal="true">
          <form onSubmit={handleSaveForm} className="admin-drawer">
            <div className="admin-drawer-header">
              <div>
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                  {form.id ? `Edit ${form.name}` : 'Add New Ziyarat Shrine'}
                </h2>
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Configure GPS pin, check-in geofence, Urus calendar sync, and history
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
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="admin-label">Mazar / Shrine Name *</label>
                  <input
                    type="text"
                    required
                    className="admin-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Raudat Tahera"
                  />
                </div>
                <div>
                  <label className="admin-label">Subtitle *</label>
                  <input
                    type="text"
                    required
                    className="admin-input"
                    value={form.subtitle}
                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                    placeholder="e.g. 51st & 52nd al-Dai al-Mutlaq"
                  />
                </div>
              </div>

              <div>
                <label className="admin-label">Madfun Personalities (one per line) *</label>
                <textarea
                  required
                  className="admin-textarea"
                  style={{ minHeight: '64px' }}
                  value={form.personalitiesText}
                  onChange={(e) => setForm({ ...form, personalitiesText: e.target.value })}
                  placeholder={'Syedna Taher Saifuddin RA\nSyedna Mohammed Burhanuddin RA'}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.65rem' }}>
                <div>
                  <label className="admin-label">Region</label>
                  <select
                    className="admin-select"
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
                  <label className="admin-label">City *</label>
                  <input
                    type="text"
                    required
                    className="admin-input"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                  />
                </div>
                <div>
                  <label className="admin-label">State/Province *</label>
                  <input
                    type="text"
                    required
                    className="admin-input"
                    value={form.stateOrProvince}
                    onChange={(e) => setForm({ ...form, stateOrProvince: e.target.value })}
                  />
                </div>
                <div>
                  <label className="admin-label">Country *</label>
                  <input
                    type="text"
                    required
                    className="admin-input"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                  />
                </div>
              </div>

              {/* Interactive OpenStreetMap & Geofence Section */}
              <div
                style={{
                  padding: '0.95rem',
                  borderRadius: '11px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: '0.88rem', marginBottom: '0.65rem' }}>
                  📍 Interactive Map Pin & Geofence Radius
                </div>
                <OsmLocationPicker
                  latitude={form.latitude}
                  longitude={form.longitude}
                  geofenceRadiusMeters={form.geofenceRadiusMeters}
                  onChangeCoordinates={(lat, lng) =>
                    setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
                  }
                />
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1fr',
                    gap: '0.65rem',
                    marginTop: '0.75rem',
                  }}
                >
                  <div>
                    <label className="admin-label">Latitude</label>
                    <input
                      type="number"
                      step="any"
                      required
                      className="admin-input"
                      value={form.latitude}
                      onChange={(e) =>
                        setForm({ ...form, latitude: parseFloat(e.target.value) || 0 })
                      }
                    />
                  </div>
                  <div>
                    <label className="admin-label">Longitude</label>
                    <input
                      type="number"
                      step="any"
                      required
                      className="admin-input"
                      value={form.longitude}
                      onChange={(e) =>
                        setForm({ ...form, longitude: parseFloat(e.target.value) || 0 })
                      }
                    />
                  </div>
                  <div>
                    <label className="admin-label">Geofence (meters)</label>
                    <input
                      type="number"
                      min={25}
                      max={5000}
                      required
                      className="admin-input"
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

              {/* Urus & Calendar Auto-Sync */}
              <div
                style={{
                  padding: '0.95rem',
                  borderRadius: '11px',
                  backgroundColor: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#166534' }}>
                    🌙 Annual Urus Mubarak & Calendar Sync
                  </span>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', fontWeight: 700, color: '#166534' }}>
                    <input
                      type="checkbox"
                      checked={form.syncUrusToCalendar}
                      onChange={(e) =>
                        setForm({ ...form, syncUrusToCalendar: e.target.checked })
                      }
                    />
                    <span>Auto-sync Urus to Master Calendar</span>
                  </label>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 0.7fr 0.8fr', gap: '0.65rem', marginBottom: '0.65rem' }}>
                  <div>
                    <label className="admin-label">Urus Misri Month</label>
                    <select
                      className="admin-select"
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
                    <label className="admin-label">Urus Day</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      required
                      className="admin-input"
                      value={form.urusHijriDay}
                      onChange={(e) =>
                        setForm({ ...form, urusHijriDay: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div>
                    <label className="admin-label">Base Reward (NP)</label>
                    <input
                      type="number"
                      min={5}
                      max={1000}
                      required
                      className="admin-input"
                      value={form.noorPointsReward}
                      onChange={(e) =>
                        setForm({ ...form, noorPointsReward: Number(e.target.value) })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="admin-label">Urus Occasion Title *</label>
                  <input
                    type="text"
                    required
                    className="admin-input"
                    value={form.urusTitle}
                    onChange={(e) => setForm({ ...form, urusTitle: e.target.value })}
                    placeholder="e.g. Urus Mubarak Syedna Mohammed Burhanuddin RA"
                  />
                </div>
              </div>

              <div>
                <label className="admin-label">Architectural Note *</label>
                <textarea
                  required
                  className="admin-textarea"
                  style={{ minHeight: '64px' }}
                  value={form.architecturalNote}
                  onChange={(e) => setForm({ ...form, architecturalNote: e.target.value })}
                />
              </div>

              <div>
                <label className="admin-label">Historical Narrative *</label>
                <textarea
                  required
                  className="admin-textarea"
                  value={form.history}
                  onChange={(e) => setForm({ ...form, history: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="admin-label">Visiting Hours *</label>
                  <input
                    type="text"
                    required
                    className="admin-input"
                    value={form.visitingHours}
                    onChange={(e) => setForm({ ...form, visitingHours: e.target.value })}
                  />
                </div>
                <div>
                  <label className="admin-label">Amenities (comma-separated)</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={form.amenitiesText}
                    onChange={(e) => setForm({ ...form, amenitiesText: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="admin-label">Hero Photo URLs (one URL per line)</label>
                <textarea
                  className="admin-textarea"
                  style={{ minHeight: '64px' }}
                  value={form.heroImagesText}
                  onChange={(e) => setForm({ ...form, heroImagesText: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                />
                {previewUrls.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                    {previewUrls.map((url, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={i}
                        src={url}
                        alt={`Preview ${i + 1}`}
                        style={{
                          width: '78px',
                          height: '54px',
                          objectFit: 'cover',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="admin-label">“Did You Know?” Facts (one per line)</label>
                <textarea
                  className="admin-textarea"
                  style={{ minHeight: '64px' }}
                  value={form.didYouKnowText}
                  onChange={(e) => setForm({ ...form, didYouKnowText: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '0.86rem' }}>
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  <span>Visible in App</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '0.86rem' }}>
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  />
                  <span>Featured Shrine</span>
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
                {saving ? 'Saving...' : form.id ? 'Save Ziyarat Site' : 'Create Ziyarat Site'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <div className="admin-backdrop admin-modal-center" role="dialog" aria-modal="true">
          <div className="admin-dialog">
            <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.15rem', fontWeight: 800 }}>
              Delete “{confirmDelete.name}”?
            </h3>
            <p style={{ margin: '0 0 1.25rem', fontSize: '0.9rem', color: '#475569', lineHeight: 1.5 }}>
              This site currently has 0 logged pilgrim visits and can be deleted permanently.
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
                Delete Site
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
