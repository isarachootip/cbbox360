/**
 * modules/ai-packs/index.js — Registers industry AI business packs into the core AI pack registry.
 * Keeps core/ free of industry-specific prompts and fast-path rules.
 */
import { registerBusinessPack } from '../../core/server/ai/packs/registry.js';
import { hospitalPack } from './hospitalPack.js';
import { fnbSteakbossPack } from './fnbSteakbossPack.js';
import { insurancePack, b2bWholesalePack } from './insuranceWholesalePacks.js';

export const INDUSTRY_AI_PACKS = [hospitalPack, fnbSteakbossPack, insurancePack, b2bWholesalePack];

export const registerIndustryAiPacks = () => {
  INDUSTRY_AI_PACKS.forEach(registerBusinessPack);
};
