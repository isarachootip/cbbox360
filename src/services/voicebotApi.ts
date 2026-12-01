import type {
  HisPatientSummary,
  HospitalSiteId,
  VoicebotCallSessionLog,
} from '../types';
import { normalizeThaiPhone } from '../domain/telephony/phoneMatcher';

const VOICEBOT_SESSIONS_KEY = 'cb360_voicebot_sessions_v1';

const LOCAL_HIS_SANDBOX: readonly HisPatientSummary[] = [
  {
    hn: 'HN-6904812',
    fullName: 'สมชาย ใจดี',
    phone: '0812345678',
    siteId: 'phuket_dibuk',
    bloodType: 'O',
    drugAllergies: ['Penicillin', 'Ibuprofen'],
    preferredDepartment: 'ศูนย์อายุรกรรมหัวใจ',
    preferredDoctor: 'นพ. กิตติพงศ์ วงศ์เวช',
  },
  {
    hn: 'HN-7201194',
    fullName: 'นภัสวรรณ ศรีสุข',
    phone: '0898765432',
    siteId: 'siriroj',
    bloodType: 'A',
    drugAllergies: [],
    preferredDepartment: 'ศูนย์กระดูกและข้อ (Orthopedics)',
    preferredDoctor: 'พญ. สุกัญญา เลิศวิไล',
  },
  {
    hn: 'HN-7503308',
    fullName: 'Elena Petrova',
    phone: '0824448899',
    siteId: 'phuket_dibuk',
    bloodType: 'B',
    drugAllergies: ['Aspirin'],
    preferredDepartment: 'ศูนย์หัวใจ (Heart Center)',
    preferredDoctor: 'นพ. กิตติพงศ์ วงศ์เวช',
  },
];

export const loadStoredVoicebotSessions = (): VoicebotCallSessionLog[] => {
  try {
    const raw = sessionStorage.getItem(VOICEBOT_SESSIONS_KEY);
    return raw ? (JSON.parse(raw) as VoicebotCallSessionLog[]) : [];
  } catch {
    return [];
  }
};

export const saveStoredVoicebotSessions = (items: VoicebotCallSessionLog[]): void => {
  try {
    sessionStorage.setItem(VOICEBOT_SESSIONS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
};

export const syncVoicebotSessionToBackend = async (
  session: VoicebotCallSessionLog
): Promise<void> => {
  try {
    await fetch('/api/voice-ai/voicebot/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(session),
    });
  } catch {
    // Graceful offline fallback
  }
};

export const lookupHisPatientByPhone = async (
  phone: string,
  siteId?: HospitalSiteId
): Promise<HisPatientSummary | null> => {
  const norm = normalizeThaiPhone(phone) || phone.replace(/\D/g, '');
  if (!norm) return null;

  try {
    const params = new URLSearchParams({ phone: norm });
    if (siteId) params.set('siteId', siteId);
    const res = await fetch(`/api/voice-ai/his/patient?${params.toString()}`, {
      credentials: 'include',
    });
    if (res.ok) {
      const data = (await res.json()) as { patient?: HisPatientSummary | null };
      if (data.patient) return data.patient;
    }
  } catch {
    // Offline fallback below
  }

  return (
    LOCAL_HIS_SANDBOX.find((p) => p.phone === norm && (!siteId || p.siteId === siteId)) ||
    LOCAL_HIS_SANDBOX.find((p) => p.phone === norm) ||
    null
  );
};
