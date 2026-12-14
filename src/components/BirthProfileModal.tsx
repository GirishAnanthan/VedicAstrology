import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import type { BirthInput } from '../engine/types';
import { CITIES, type CityLocation } from '../data/cities';
import { resolveHistoricalTimezoneMinutes } from '../engine/historicalTz';
import { formatDateDMY } from '../utils/dateFormat';

interface BirthProfileModalProps {
  initial?: BirthInput;
  onSave: (input: BirthInput) => void;
  onClose: () => void;
}

function getTimezoneOffsetMinutes(
  ianaZone: string | undefined,
  dateStr: string,
  timeStr: string,
  longitude = 77.2,
  country?: string
): number | null {
  return resolveHistoricalTimezoneMinutes(ianaZone, dateStr, timeStr, longitude, country);
}

export const BirthProfileModal: React.FC<BirthProfileModalProps> = ({
  initial,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(initial?.name || 'New Native');
  const [date, setDate] = useState(initial?.date || '1995-08-15');
  const [time, setTime] = useState(initial?.time || '08:30:00');
  const [placeName, setPlaceName] = useState(initial?.placeName || 'New Delhi, India');
  const [latitude, setLatitude] = useState(String(initial?.latitude ?? 28.6139));
  const [longitude, setLongitude] = useState(String(initial?.longitude ?? 77.209));
  const [tzMinutes, setTzMinutes] = useState(String(initial?.timezoneOffsetMinutes ?? 330));
  const [elevationMeters, setElevationMeters] = useState(String(initial?.elevationMeters ?? 0));
  const [birthTimeUncertain, setBirthTimeUncertain] = useState(Boolean(initial?.birthTimeUncertain));
  const [gender, setGender] = useState<'male' | 'female' | 'other'>(initial?.gender || 'male');
  const [step, setStep] = useState<1 | 2 | 3>(() => (initial ? 3 : 1));
  const [cityQuery, setCityQuery] = useState('');
  const [onlineResults, setOnlineResults] = useState<CityLocation[]>([]);
  const [searchingOnline, setSearchingOnline] = useState(false);
  const [lookupStatus, setLookupStatus] = useState<string | null>(null);
  const skipNextDebounceRef = useRef(false);

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return CITIES.slice(0, 8);
    return CITIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q)
    ).slice(0, 10);
  }, [cityQuery]);

  const applyCity = (city: CityLocation, clearSearch = true) => {
    const labelParts = [city.name, city.region, city.country].filter(
      (part, idx, arr) => part && arr.indexOf(part) === idx
    );
    const label =
      labelParts.length >= 2 ? `${city.name}, ${city.country}` : labelParts.join(', ');
    const exactTz = getTimezoneOffsetMinutes(city.timezoneName, date, time, city.longitude, city.country);
    setPlaceName(label);
    setLatitude(city.latitude.toFixed(4));
    setLongitude(city.longitude.toFixed(4));
    setTzMinutes(String(exactTz !== null ? exactTz : city.timezoneOffsetMinutes));
    if (clearSearch) {
      setCityQuery('');
      setOnlineResults([]);
      setLookupStatus(`Selected: ${labelParts.join(', ')}`);
    }
  };

  const handleOnlineSearch = async () => {
    const q = cityQuery.trim();
    if (!q) return;
    setSearchingOnline(true);
    setLookupStatus(null);
    let mapped: CityLocation[] = [];

    try {
      // 1. Primary: Open-Meteo Geocoding API (CORS-friendly, includes exact IANA timezone)
      const omResp = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`
      );
      if (omResp.ok) {
        const omData = (await omResp.json()) as {
          results?: Array<{
            name: string;
            admin1?: string;
            country?: string;
            latitude: number;
            longitude: number;
            timezone?: string;
          }>;
        };
        if (omData.results && omData.results.length > 0) {
          mapped = omData.results.map((r) => {
            const estOffset = Math.round((r.longitude / 15) * 2) * 30;
            const computedTz = getTimezoneOffsetMinutes(r.timezone, date, time, r.longitude, r.country);
            return {
              name: r.name,
              region: r.admin1 || '',
              country: r.country || '',
              latitude: r.latitude,
              longitude: r.longitude,
              timezoneOffsetMinutes: computedTz !== null ? computedTz : estOffset,
              timezoneName: r.timezone || 'UTC',
            };
          });
        }
      }

      // 2. Fallback: OpenStreetMap Nominatim (if Open-Meteo returned empty for e.g. comma-separated query)
      if (mapped.length === 0) {
        const nomResp = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`
        );
        if (nomResp.ok) {
          const data = (await nomResp.json()) as Array<{
            display_name: string;
            lat: string;
            lon: string;
            address?: {
              city?: string;
              town?: string;
              village?: string;
              state?: string;
              country?: string;
            };
          }>;
          mapped = data.map((d) => {
            const lon = Number(d.lon);
            const estOffset = Math.round((lon / 15) * 2) * 30;
            const country = d.address?.country || d.display_name.split(',').pop()?.trim() || '';
            const isIndia = country.toLowerCase() === 'india' || d.display_name.toLowerCase().includes('india');
            const namePart =
              d.address?.city ||
              d.address?.town ||
              d.address?.village ||
              d.display_name.split(',')[0].trim();
            const regionPart = d.address?.state || d.display_name.split(',')[1]?.trim() || '';
            return {
              name: namePart,
              region: regionPart,
              country,
              latitude: Number(d.lat),
              longitude: lon,
              timezoneOffsetMinutes: isIndia ? 330 : estOffset,
              timezoneName: isIndia ? 'Asia/Kolkata' : 'UTC',
            };
          });
        }
      }

      setOnlineResults(mapped);
      if (mapped.length > 0) {
        // Automatically populate Place Label, Latitude, Longitude & UTC Offset with top match
        applyCity(mapped[0], false);
        setLookupStatus(
          mapped.length === 1
            ? `Updated coordinates for ${mapped[0].name}, ${mapped[0].country}.`
            : `Updated with top match (${mapped[0].name}, ${mapped[0].country}). Click another result below if needed.`
        );
      } else {
        setLookupStatus('No matching location found. Try just the city name or enter coordinates manually.');
      }
    } catch {
      setLookupStatus('Global Lookup is unavailable offline. Pick a built-in city or enter coordinates manually.');
    } finally {
      setSearchingOnline(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(latitude);
    const lon = Number(longitude);
    const tz = Number(tzMinutes);
    const elev = Number(elevationMeters) || 0;
    if (!date || Number.isNaN(lat) || Number.isNaN(lon) || Number.isNaN(tz)) return;
    onSave({
      id: initial?.id && !initial.id.startsWith('prashna') ? initial.id : `custom-${Date.now()}`,
      name: name.trim() || 'Native',
      date,
      time: time.length === 5 ? `${time}:00` : time,
      latitude: lat,
      longitude: lon,
      timezoneOffsetMinutes: tz,
      elevationMeters: elev,
      birthTimeUncertain,
      placeName: placeName.trim() || `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
      ayanamsha: initial?.ayanamsha || 'lahiri',
      useTrueNode: initial?.useTrueNode ?? true,
      gender,
    });
  };

  // Auto-debounced global city lookup when typing >= 3 chars
  useEffect(() => {
    const q = cityQuery.trim();
    if (skipNextDebounceRef.current) {
      skipNextDebounceRef.current = false;
      return;
    }
    if (q.length < 3) return;
    const timer = setTimeout(() => {
      void handleOnlineSearch();
    }, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cityQuery]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
      <div className="jyotish-card w-full max-w-xl max-h-[92vh] overflow-y-auto p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3 mb-4">
          <div>
            <h2 className="font-serif-display text-2xl font-semibold text-[var(--ink-primary)]">
              {initial ? 'Update Birth Details' : 'Create Personal Horoscope'}
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              {initial
                ? 'Edit exact birth date, time, or place for high astronomical precision'
                : '3 quick steps — enter birth details once for daily guidance, Q&A & compatibility'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--ink-muted)] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean 3-Step Indicator */}
        {!initial && (
          <div className="grid grid-cols-3 gap-2 mb-4 text-[11px]">
            {(
              [
                [1, '1. Who & Birth Time'],
                [2, '2. Birth City'],
                [3, '3. Confirm & Save'],
              ] as const
            ).map(([sNum, label]) => (
              <button
                key={sNum}
                type="button"
                onClick={() => setStep(sNum)}
                className={`rounded-lg py-1.5 px-2 font-semibold border cursor-pointer transition-colors ${
                  step === sNum
                    ? 'border-[var(--accent-sindoor)] bg-[var(--accent-sindoor)]/10 text-[var(--accent-sindoor)]'
                    : step > sNum
                      ? 'border-[var(--accent-peacock)]/40 bg-[var(--badge-benefic-bg)]/40 text-[var(--badge-benefic-ink)]'
                      : 'border-[var(--border-hairline)] text-[var(--ink-muted)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {(initial || step === 1 || step === 3) && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                    Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-3 py-2 text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-brass)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                    Gender (for Pronouns &amp; Matching)
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-3 py-2 text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-brass)]"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                    Date of Birth
                    {date && (
                      <span className="font-mono-tech text-[10px] text-[var(--accent-peacock)] ml-1.5">
                        ({formatDateDMY(date)})
                      </span>
                    )}
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-3 py-2 text-sm font-mono-tech text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-brass)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                    Birth Time (24h HH:MM:SS)
                  </label>
                  <input
                    type="time"
                    step="1"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    required
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-3 py-2 text-sm font-mono-tech text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-brass)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                    Elevation (meters)
                  </label>
                  <input
                    type="number"
                    value={elevationMeters}
                    onChange={(e) => setElevationMeters(e.target.value)}
                    title="Altitude above sea level improves sunrise/sunset precision"
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-3 py-2 text-sm font-mono-tech text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-brass)]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <label className="inline-flex items-center gap-2 text-[var(--ink-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={birthTimeUncertain}
                    onChange={(e) => setBirthTimeUncertain(e.target.checked)}
                    className="accent-[var(--accent-sindoor)]"
                  />
                  Not sure of exact birth time (prioritizes reliable Moon sign, yearly cycles &amp; BTR)
                </label>
                {date && date < '1945-10-16' && (
                  <span className="px-2 py-0.5 rounded bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)] font-mono-tech text-[10px]">
                    Historical Timezone Check Active ({date < '1906-01-01' ? 'Pre-1906 LMT' : '1942-45 War Time'})
                  </span>
                )}
              </div>
            </>
          )}

          {/* City Picker */}
          {(initial || step === 2 || step === 3) && (
            <>
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3 space-y-2">
            <label className="block text-xs font-medium text-[var(--ink-secondary)]">
              Birth Location Lookup
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-2.5 top-2.5 text-[var(--ink-muted)]" />
                <input
                  type="text"
                  placeholder="Search Indian or world city (e.g. Varanasi, Mumbai, London)..."
                  value={cityQuery}
                  onChange={(e) => {
                    setCityQuery(e.target.value);
                    setOnlineResults([]);
                    setLookupStatus(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleOnlineSearch();
                    }
                  }}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-8 pr-3 py-1.5 text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-brass)]"
                />
              </div>
              <button
                type="button"
                onClick={handleOnlineSearch}
                disabled={searchingOnline || !cityQuery.trim()}
                className="px-3 py-1.5 rounded-lg border border-[var(--border-strong)] text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] disabled:opacity-50 cursor-pointer"
              >
                {searchingOnline ? 'Searching...' : 'Global Lookup'}
              </button>
            </div>

            {lookupStatus && (
              <div className="text-[11px] font-medium text-[var(--accent-peacock)]">
                {lookupStatus}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 pt-1">
              {(onlineResults.length > 0 ? onlineResults : filteredCities).map((c, idx) => (
                <button
                  key={`${c.name}-${c.latitude}-${c.longitude}-${idx}`}
                  type="button"
                  onClick={() => applyCity(c)}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--ink-secondary)] hover:border-[var(--accent-brass)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  <MapPin className="w-3 h-3 text-[var(--accent-sindoor)]" />
                  {c.name}
                  {c.region ? `, ${c.region}` : ''}
                  {c.country ? `, ${c.country}` : ''}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Place Label
              </label>
              <input
                type="text"
                value={placeName}
                onChange={(e) => setPlaceName(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Latitude (°N)
              </label>
              <input
                type="number"
                step="0.0001"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                required
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2.5 py-1.5 text-xs font-mono-tech text-[var(--ink-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Longitude (°E)
              </label>
              <input
                type="number"
                step="0.0001"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                required
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2.5 py-1.5 text-xs font-mono-tech text-[var(--ink-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                UTC Offset (min)
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  value={tzMinutes}
                  onChange={(e) => setTzMinutes(e.target.value)}
                  title="330 = IST (+5:30), 0 = UTC, -300 = EST (-5:00)"
                  required
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2.5 py-1.5 text-xs font-mono-tech text-[var(--ink-primary)]"
                />
                <button
                  type="button"
                  onClick={() => setTzMinutes((v) => String((Number(v) || 0) + 60))}
                  title="Add +60m Daylight Saving (DST) offset"
                  className="shrink-0 rounded border border-[var(--border-hairline)] px-1.5 py-1.5 text-[10px] font-mono-tech text-[var(--accent-peacock)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  +DST
                </button>
              </div>
            </div>
          </div>
            </>
          )}

          <div className="flex justify-between items-center gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <div>
              {!initial && step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                  className="px-3.5 py-2 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  ← Back
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-[var(--border-hairline)] text-sm text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                Cancel
              </button>
              {!initial && step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                  className="px-5 py-2 rounded-lg bg-[var(--accent-peacock)] text-white text-sm font-medium hover:opacity-90 cursor-pointer"
                >
                  Next →
                </button>
              ) : (
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[var(--accent-sindoor)] text-white text-sm font-medium hover:opacity-90 cursor-pointer"
                >
                  {initial ? 'Save Changes' : 'See My Horoscope'}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
