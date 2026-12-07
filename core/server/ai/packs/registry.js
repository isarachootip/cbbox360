/**
 * packs/registry.js — Industry-agnostic AI business pack registry.
 * Core ships only the general pack; industry packs register from modules/ at startup.
 */
import { generalPack } from './generalPack.js';

export const DEFAULT_PACK_ID = generalPack.id;

const packsMap = new Map([[generalPack.id, generalPack]]);

export const registerBusinessPack = (pack) => {
  if (!pack?.id || typeof pack.systemPrompt !== 'string') {
    throw new Error('INVALID_AI_PACK: id and systemPrompt are required');
  }
  packsMap.set(pack.id, pack);
};

export const getBusinessPack = (packId) => packsMap.get(String(packId || '').trim()) || null;

export const listBusinessPacks = () =>
  Array.from(packsMap.values()).map(({ id, name, description, defaultTools, fastPathRules }) => ({
    id,
    name,
    description,
    toolCount: (defaultTools || []).length,
    fastPathRuleCount: (fastPathRules || []).length,
  }));
