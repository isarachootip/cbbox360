import { createAiHubApp } from './app.js';

const PORT = Number(process.env.AI_HUB_PORT || 4100);
const { app, providerRegistry } = createAiHubApp();

app.listen(PORT, () => {
  const status = providerRegistry.getStatus();
  console.log(
    `🧠 [AI Hub Service] Running on http://localhost:${PORT} (provider=${status.activeProvider}, mode=${status.deploymentMode})`
  );
});
