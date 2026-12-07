import pg from 'pg';
import { createAiHubApp } from './app.js';
import { createPgVectorRagStore } from './rag/pgVectorStore.js';
import { createRagService } from './rag/ragService.js';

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
