import { hisConnectorManifest } from '../../connectors/his-connector/manifest.js';

const voicebotSessionStore = [];

export const listVoicebotSessions = () => [...voicebotSessionStore];

export const saveVoicebotSession = (session) => {
  voicebotSessionStore.unshift(session);
  if (voicebotSessionStore.length > 100) {
    voicebotSessionStore.length = 100;
  }
  return session;
};

export const lookupHisPatientRecord = async ({ hn, phone, siteId }) => {
  if (hn) {
    return hisConnectorManifest.lookupPatientByHn(hn);
  }
  if (phone) {
    return hisConnectorManifest.lookupPatientByPhone(phone, siteId);
  }
  return null;
};
