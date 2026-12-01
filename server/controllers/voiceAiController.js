import { analyzeVoiceTranscript } from '../services/voiceAiService.js';

export const analyzeCall = async (req, res) => {
  try {
    const { transcript, department, callerName, siteLabel } = req.body || {};

    if (!Array.isArray(transcript) || transcript.length === 0) {
      return res.status(400).json({ error: 'transcript must be a non-empty array' });
    }

    const sanitized = transcript
      .filter((t) => t && typeof t.text === 'string' && t.text.trim().length > 0)
      .map((t) => ({
        speaker: t.speaker === 'agent' ? 'agent' : 'caller',
        text: t.text.trim().slice(0, 1000),
        timestamp: typeof t.timestamp === 'string' ? t.timestamp : undefined,
      }));

    if (sanitized.length === 0) {
      return res.status(400).json({ error: 'transcript contains no valid utterances' });
    }

    const analysis = await analyzeVoiceTranscript({
      transcript: sanitized,
      department: typeof department === 'string' ? department : '',
      callerName: typeof callerName === 'string' ? callerName : 'ผู้ป่วย',
      siteLabel: typeof siteLabel === 'string' ? siteLabel : '',
    });

    return res.json(analysis);
  } catch (err) {
    console.error('[Voice AI Analyze Error]:', err);
    return res.status(500).json({ error: 'Failed to analyze call transcript' });
  }
};
