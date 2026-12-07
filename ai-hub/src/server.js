import fs from 'fs';
import path from 'path';
import pg from 'pg';
import { createAiHubApp } from './app.js';
import { createPgVectorRagStore } from './rag/pgVectorStore.js';
import { createRagService } from './rag/ragService.js';

// Load local .env automatically when present (mirrors CB360 standalone behavior)
try {
  const envPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq > 0) {
        const key = trimmed.slice(0, eq).trim();
        const val = trimmed.slice(eq + 1).trim();
        if (key && !process.env[key]) process.env[key] = val;
      }
    }
  }
} catch {
  // Ignore .env read errors
}

const PORT = Number(process.env.AI_HUB_PORT || 4100);
const dbUrl = (process.env.AI_HUB_DATABASE_URL || '').trim();

const ragService = dbUrl
  ? createRagService({
      store: createPgVectorRagStore({ pool: new pg.Pool({ connectionString: dbUrl }) }),
    })
  : undefined;

const { app, providerRegistry, ragService: activeRag } = createAiHubApp({ ragService });

app.listen(PORT, () => {
  const status = providerRegistry.getStatus();
  const ragStatus = activeRag.getStatus();
  console.log(
    `🧠 [AI Hub Service] Running on http://localhost:${PORT} (provider=${status.activeProvider}, mode=${status.deploymentMode}, rag=${ragStatus.storageMode}/${ragStatus.embeddingProvider})`
  );
});
