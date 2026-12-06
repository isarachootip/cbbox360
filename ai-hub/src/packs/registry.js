import { hospitalPack } from './hospitalPack.js';
import { fnbSteakbossPack } from './fnbSteakbossPack.js';
import { insurancePack, b2bWholesalePack } from './genericPacks.js';

const packsMap = new Map([
  [hospitalPack.id, hospitalPack],
  [fnbSteakbossPack.id, fnbSteakbossPack],
  [insurancePack.id, insurancePack],
  [b2bWholesalePack.id, b2bWholesalePack],
]);

export const getBusinessPack = (packId) => packsMap.get(String(packId || '').trim()) || null;

export const listBusinessPacks = () =>
  Array.from(packsMap.values()).map(({ id, name, description, defaultTools, fastPathRules }) => ({
    id,
    name,
    description,
    toolCount: (defaultTools || []).length,
    fastPathRuleCount: (fastPathRules || []).length,
  }));
