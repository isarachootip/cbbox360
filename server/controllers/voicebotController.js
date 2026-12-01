import {
  listVoicebotSessions,
  lookupHisPatientRecord,
  saveVoicebotSession,
} from '../services/voicebotService.js';

export const recordVoicebotSession = (req, res) => {
  try {
    const session = req.body;
    if (!session || typeof session.spokenInput !== 'string' || !session.decision) {
      return res.status(400).json({ error: 'Valid voicebot session payload is required' });
    }
    const saved = saveVoicebotSession(session);
    return res.status(201).json({ success: true, session: saved });
  } catch (err) {
    console.error('[Voicebot Session Error]:', err);
    return res.status(500).json({ error: 'Failed to save voicebot session' });
  }
};

export const getVoicebotSessions = (_req, res) => {
  return res.status(200).json({
    success: true,
    sessions: listVoicebotSessions(),
  });
};

export const lookupHisPatient = async (req, res) => {
  try {
    const hn = typeof req.query?.hn === 'string' ? req.query.hn : '';
    const phone = typeof req.query?.phone === 'string' ? req.query.phone : '';
    const siteId = typeof req.query?.siteId === 'string' ? req.query.siteId : '';
    const patient = await lookupHisPatientRecord({ hn, phone, siteId });
    return res.status(200).json({ success: true, patient });
  } catch (err) {
    console.error('[HIS Patient Lookup Error]:', err);
    return res.status(500).json({ error: 'Failed to lookup HIS patient' });
  }
};
