import { createGeminiAdapter } from './geminiAdapter.js';
import { createOpenAiCompatibleAdapter } from './openAiCompatibleAdapter.js';
import { createDeterministicAdapter } from './deterministicAdapter.js';

export const createProviderRegistry = (options = {}) => {
  const adapters = {
    gemini: options.geminiAdapter || createGeminiAdapter(options.gemini),
    openai_compatible:
      options.openAiCompatibleAdapter || createOpenAiCompatibleAdapter(options.openAiCompatible),
    deterministic: options.deterministicAdapter || createDeterministicAdapter(),
  };

  const getDefaultProviderId = () => {
    const configured = (options.defaultProvider ?? process.env.AI_HUB_PROVIDER ?? '').trim();
    if (configured && adapters[configured]) return configured;
    if (adapters.openai_compatible.isConfigured()) return 'openai_compatible';
    if (adapters.gemini.isConfigured()) return 'gemini';
    return 'deterministic';
  };

  const resolveAdapter = (providerOverride) => {
    const desired = providerOverride || getDefaultProviderId();
    const adapter = adapters[desired];
    if (adapter && adapter.isConfigured()) {
      return adapter;
    }
    return adapters.deterministic;
  };

  const getStatus = () => {
    const active = resolveAdapter();
    return {
      activeProvider: active.id,
      deploymentMode: active.mode,
      activeModel: active.model,
      availableProviders: Object.values(adapters).map((a) => ({
        id: a.id,
        mode: a.mode,
        configured: a.isConfigured(),
        model: a.model,
      })),
    };
  };

  return {
    resolveAdapter,
    getStatus,
  };
};
