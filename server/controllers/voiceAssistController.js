import {
  executeCallTransfer,
  generateLiveAssistSuggestions,
} from '../services/voiceAssistService.js';

export const liveAssist = async (req, res) => {
  try {
    const { utterance, siteLabel, callerName, recentTurns } = req.body || {};
    if (typeof utterance !== 'string' || !utterance.trim()) {
      return res.status(400).json({ error: 'utterance is required' });
    }

    const aiResult = await generateLiveAssistSuggestions({
      utterance: utterance.trim().slice(0, 1000),
      siteLabel: typeof siteLabel === 'string' ? siteLabel : undefined,
      callerName: typeof callerName === 'string' ? callerName : undefined,
      recentTurns: Array.isArray(recentTurns) ? recentTurns : [],
    });

    if (!aiResult) {
      return res.status(200).json({ fallback: true });
    }

    return res.json(aiResult);
  } catch (err) {
    console.error('[Voice Live Assist Error]:', err);
    return res.status(500).json({ error: 'Failed to generate live assist' });
  }
};

export const transferCall = async (req, res) => {
  try {
    const { callId, targetName, targetExt } = req.body || {};
    if (typeof targetExt !== 'string' || !targetExt.trim()) {
      return res.status(400).json({ error: 'targetExt is required' });
    }

    const result = await executeCallTransfer({
      callId: typeof callId === 'string' ? callId : undefined,
      targetName: typeof targetName === 'string' ? targetName.trim() : `Ext ${targetExt.trim()}`,
      targetExt: targetExt.trim(),
    });

    return res.json(result);
  } catch (err) {
    console.error('[Voice Transfer Error]:', err);
    return res.status(500).json({ error: 'Failed to transfer call' });
  }
};
