import type { BirthInput } from '../engine/types';

export const SAMPLE_PROFILES: BirthInput[] = [
  {
    id: 'vivekananda',
    name: 'Swami Vivekananda',
    date: '1863-01-12',
    time: '06:33:00',
    latitude: 22.5726,
    longitude: 88.3639,
    timezoneOffsetMinutes: 353, // LMT Calcutta (+5h53m before IST)
    placeName: 'Kolkata, India (LMT)',
    ayanamsha: 'lahiri',
    useTrueNode: true,
    gender: 'male',
  },
  {
    id: 'kalam',
    name: 'Dr. A.P.J. Abdul Kalam',
    date: '1931-10-15',
    time: '01:15:00',
    latitude: 9.2876,
    longitude: 79.3129,
    timezoneOffsetMinutes: 330,
    placeName: 'Rameswaram, India',
    ayanamsha: 'lahiri',
    useTrueNode: true,
    gender: 'male',
  },
  {
    id: 'einstein',
    name: 'Albert Einstein',
    date: '1879-03-14',
    time: '11:30:00',
    latitude: 48.4011,
    longitude: 9.9876,
    timezoneOffsetMinutes: 40, // Ulm LMT (+0h40m)
    placeName: 'Ulm, Germany (LMT)',
    ayanamsha: 'lahiri',
    useTrueNode: true,
    gender: 'male',
  },
  {
    id: 'gandhi',
    name: 'Mahatma Gandhi',
    date: '1869-10-02',
    time: '07:12:00',
    latitude: 21.6417,
    longitude: 69.6293,
    timezoneOffsetMinutes: 279, // Porbandar LMT (+4h39m)
    placeName: 'Porbandar, India (LMT)',
    ayanamsha: 'lahiri',
    useTrueNode: true,
    gender: 'male',
  },
  {
    id: 'indira',
    name: 'Indira Gandhi',
    date: '1917-11-19',
    time: '23:11:00',
    latitude: 25.4358,
    longitude: 81.8463,
    timezoneOffsetMinutes: 330,
    placeName: 'Prayagraj, India',
    ayanamsha: 'lahiri',
    useTrueNode: true,
    gender: 'female',
  },
];

export function createRightNowPrashna(
  latitude = 28.6139,
  longitude = 77.2090,
  timezoneOffsetMinutes = 330,
  placeName = 'New Delhi, India'
): BirthInput {
  const now = new Date();
  const local = new Date(now.getTime() + timezoneOffsetMinutes * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    id: 'prashna-now',
    name: 'Prashna (Current Sky)',
    date: `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`,
    time: `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}:${pad(local.getUTCSeconds())}`,
    latitude,
    longitude,
    timezoneOffsetMinutes,
    placeName,
    ayanamsha: 'lahiri',
    useTrueNode: true,
  };
}
