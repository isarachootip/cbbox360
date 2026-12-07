import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from './server/config/env.js';
import apiRoutes from './server/routes/index.js';
import webhookRoutes from './server/routes/webhookRoutes.js';
import { initBotSettingsFromDb } from './server/services/botEngineService.js';
import { initLineConfigFromDb } from './server/services/lineService.js';
import { ensureDatabaseSchema } from './server/services/dbInitService.js';
import { ensureAllSeedAccounts, ensureOperatorAccounts } from './server/services/userSeedService.js';
import { userRepository } from './server/repositories/userRepository.js';
import { hashPassword } from './server/utils/cryptoUtils.js';
import { query } from './db.js';
import { runMigrations } from './core/server/db/migrationRunner.js';
import { createTenantResolverMiddleware } from './core/server/tenancy/tenantResolverMiddleware.js';
import { bootstrapOnPremContract } from './core/server/template-engine/onPremBootstrap.js';
import { ensureDefaultDemoTenants } from './core/server/template-engine/demoTenantSeeder.js';
import { tenantRepository } from './core/server/tenancy/tenantRepository.js';
import { ensureAllTenantsSeedUsers } from './server/services/tenantUserSeedService.js';
import { mountEmbeddedAiHub } from './server/services/aiHubEmbedded.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = env.PORT;
app.set('trust proxy', env.TRUST_PROXY);

// Middlewares
app.use(cors());
app.use(
  express.json({
    limit: '10mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Initialize DB schema, seed accounts (PostgreSQL or in-memory fallback) & bot settings
const validSysadminPassword =
  env.SYSADMIN_INITIAL_PASSWORD.length >= 8 ? env.SYSADMIN_INITIAL_PASSWORD : undefined;
if (env.SYSADMIN_INITIAL_PASSWORD && !validSysadminPassword) {
  console.warn('⚠️ [Auth] SYSADMIN_INITIAL_PASSWORD must be at least 8 characters; ignoring it.');
}
ensureDatabaseSchema()
  .then(() =>
    runMigrations({
      db: { query },
      scope: 'core',
      migrationsDir: path.join(__dirname, 'core', 'server', 'db', 'migrations'),
    }).catch((migErr) => console.warn('⚠️ [Core Migration Notice]:', migErr.message))
  )
  .then(() =>
    bootstrapOnPremContract().then((preloaded) => {
      if (preloaded.provisioned) {
        console.log(`🏢 [On-Prem Bootstrap] Preloaded template "${preloaded.template}" for tenant "${preloaded.slug}"`);
      }
    })
  )
  .then(() =>
    ensureDefaultDemoTenants().then((seededTenants) => {
      if (seededTenants.length > 0) {
        console.log(`🏬 [Demo Tenants] Provisioned: ${seededTenants.map((t) => `${t.slug} (${t.templateId})`).join(', ')}`);
      }
    })
  )
  .then(() =>
    ensureAllSeedAccounts({
      userRepo: userRepository,
      hashPassword,
      defaultPassword: env.SEED_DEFAULT_PASSWORD,
      // Production never falls back to the guessable '1234' unless the owner chose a password on purpose.
      randomizePasswords: env.NODE_ENV === 'production' && !env.SEED_PASSWORD_EXPLICIT,
      sysadminPassword: validSysadminPassword,
    })
  )
  .then((provisioned) => {
    if (provisioned.length === 0) return;
    console.warn('🔐 [Auth] Provisioned seed accounts. Each must change password on first login:');
    provisioned.forEach((p) =>
      console.warn(`   - ${p.username} (${p.action})${p.temporaryPassword ? ` / ${p.temporaryPassword}` : ''}`)
    );
  })
  .then(() => ensureOperatorAccounts({ userRepo: userRepository, hashPassword }))
  .then((createdOps) => {
    if (createdOps.length > 0) {
      console.log(`👤 [Auth] Provisioned operator/agent accounts: ${createdOps.map((c) => c.username).join(', ')}`);
    }
  })
  .then(() =>
    ensureAllTenantsSeedUsers({
      tenantRepo: tenantRepository,
      userRepo: userRepository,
      hashPassword,
    })
  )
  .then((tenantSeeds) => {
    if (tenantSeeds.length > 0) {
      console.log(
        `🏢 [Auth] Provisioned tenant user accounts: ${tenantSeeds.map((t) => `${t.slug} (${t.createdUsernames.length})`).join(', ')}`
      );
    }
  })
  .catch((err) => console.error('❌ [Auth Seed Error]:', err.message));
initBotSettingsFromDb();
initLineConfigFromDb();

// Standalone AI Hub: embedded in-process unless AI_HUB_URL points at a remote service
const aiHub = await mountEmbeddedAiHub(app, { port: PORT }).catch((err) => {
  console.warn('⚠️ [AI Hub] Embedded mount failed:', err.message);
  return { mode: 'disabled', baseUrl: '' };
});
console.log(`🧠 [AI Hub] mode=${aiHub.mode}${aiHub.baseUrl ? ` url=${aiHub.baseUrl}` : ''}`);

// Multi-tenant Context & Isolation Resolver
const tenantResolver = createTenantResolverMiddleware();
app.use('/api', tenantResolver);
app.use('/v1/webhooks', tenantResolver);

// API Routes
app.use('/api', apiRoutes);
// Legacy / v1 webhook alias compatibility
app.use('/v1/webhooks', webhookRoutes);

// Static Frontend (Vite SPA)
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));
app.use((req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

// Start Server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 CusBox 360 Production Server running on port ${PORT}`);
  console.log(`🗄️  Database: PostgreSQL (via DATABASE_URL)`);
  console.log(`📡 API & Webhooks: http://0.0.0.0:${PORT}/api/webhooks/line/:channelId`);
});
