/**
 * botSettingsStore.js — Owns the in-memory Bot Settings state and its DB persistence.
 * Extracted from botEngineService so AI wiring can read settings without a circular import.
 */
import { query } from '../../db.js';
import { defaultBotSettings } from '../config/defaultBotSettings.js';

let botSettings = { ...defaultBotSettings };

export const initBotSettingsFromDb = async () => {
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS bot_settings (
        id TEXT PRIMARY KEY,
        config JSONB NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    const res = await query(`SELECT config FROM bot_settings WHERE id = 'default' LIMIT 1`);
    if (res.rows.length > 0 && res.rows[0].config) {
      botSettings = { ...defaultBotSettings, ...res.rows[0].config };
      console.log('🤖 [Bot Settings] Loaded configuration from database');
    } else {
      await query(
        `INSERT INTO bot_settings (id, config) VALUES ('default', $1) ON CONFLICT (id) DO NOTHING`,
        [JSON.stringify(botSettings)]
      );
    }
  } catch (err) {
    console.warn('⚠️ [Bot Settings DB Init Warning]:', err.message);
  }
};

export const getBotSettings = () => botSettings;

export const updateBotSettings = async (newConfig) => {
  botSettings = { ...botSettings, ...newConfig };
  try {
    await query(
      `INSERT INTO bot_settings (id, config, updated_at)
       VALUES ('default', $1, NOW())
       ON CONFLICT (id) DO UPDATE SET config = $1, updated_at = NOW()`,
      [JSON.stringify(botSettings)]
    );
  } catch (dbErr) {
    console.warn('⚠️ [Bot Settings DB Save Error]:', dbErr.message);
  }
  return botSettings;
};
