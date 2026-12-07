# CusBox360 (CB360) & In-Process AI Engine — System Architecture

> **รูปแบบสถาปัตยกรรม**: **Modular Monolith Core (`CB360`) + Pluggable Industry Modules & Connectors + In-Process AI Engine (`core/server/ai/`)**
> **รองรับการ Deploy**: ทั้ง **Cloud Multi-Tenant SaaS** และ **On-Premise Single-Tenant** (เช่น โรงพยาบาล / ประกัน) จาก Docker Image ชุดเดียวกัน

---

## 1. ภาพรวมสถาปัตยกรรมระบบ (High-Level System Architecture)

```mermaid
flowchart TB
    subgraph Channels["1. Channels & External Host Applications"]
        LINE["LINE OA / Facebook / Web Chat"]
        PBX["3CX Cloud PBX (Voice & CTI)"]
        EXT["Steakboss (F&B) / External POS & ERP Apps"]
    end

    subgraph Frontend["2. CB360 Web Workspace (src/ · React 18 + Vite + Tailwind)"]
        CDP["CDP & Customer 360 (Segments / Tiers / PDPA Consent)"]
        INBOX["Omnichannel Inbox & AI Copilot"]
        VOICE["Voice & AI Contact Center Hub (4 Tabs: CTI / AI QA 100% / Chatbot 24h / Voicebot IVR)"]
        ADMIN["Admin, Executive Dashboard & Connectors UI"]
    end

    subgraph Core["3. CB360 Core Platform (core/ + server/ · Express 5 + Zod)"]
        TENANCY["Tenant Resolver + AsyncLocalStorage + RLS"]
        AUTH["Auth (Scrypt + Session + 2FA TOTP) + RBAC + Audit Log"]
        ENT["Entitlement Guard & Template Engine (6 Industry Templates)"]
        COREAPI["Core Domain APIs (Contacts / Cases / SLA / Conversations / Voice AI)"]
    end

    subgraph Modules["4. Pluggable Business Modules (modules/)"]
        M_HOSP["Hospital: patient-profile, appointment"]
        M_INS["Insurance: policy, claim"]
        M_B2B["B2B & Commerce: credit-sales, order-tracking, industry-profiles"]
        M_AIPACK["ai-packs: hospital | fnb_steakboss | insurance | b2b_wholesale"]
    end

    subgraph Connectors["5. Pluggable Connectors Layer (connectors/)"]
        C_HIS["his-connector (HL7 FHIR Multi-Site: Phuket+Dibuk / Siriroj)"]
        C_INS["insurance-core Connector"]
    end

    subgraph AIEngine["6. In-Process AI Engine (core/server/ai/ · single aiGateway)"]
        H_GW["aiGateway (tenant from AsyncLocalStorage · never throws: ok/reason)"]
        H_FAST["Fast-Path Rule & KM Engine (<50ms · 0 Tokens)"]
        H_RAG["Hybrid RAG (pgvector on main DB, in-memory fallback)"]
        H_LLM["geminiClient (AI Studio AIza / Vertex Express AQ.) — the ONLY Gemini caller"]
        H_METER["Tenant Usage & Token Metering"]
    end

    subgraph Data["7. Data & Infrastructure (deploy/)"]
        PG["PostgreSQL 16 (Multi-Tenant RLS or Dedicated On-Prem DB)"]
    end

    LINE --> COREAPI
    PBX --> COREAPI
    Frontend --> Core
    TENANCY --> AUTH --> ENT --> COREAPI
    ENT --> Modules
    COREAPI --> Connectors
    COREAPI --> PG
    Modules --> PG

    C_AI_NOTE["Bot Engine / AI Copilot / Voice AI / Inbox auto-reply"] --> H_GW
    COREAPI --> C_AI_NOTE
    M_AIPACK -->|"registerBusinessPack()"| H_GW
    H_GW --> H_FAST
    H_FAST -->|"Miss / Complex"| H_RAG --> H_LLM
    H_FAST --> H_METER
    H_LLM --> H_METER
```

---

## 2. รายละเอียดโมดูลทั้งหมดในระบบ (Module Inventory)

### 2.1 Core Platform Subsystems (`core/server/` & `server/`)
แกนกลางที่ **ไม่ผูกกับธุรกิจใดธุรกิจหนึ่ง** (บังคับด้วย Automated Boundary Test ใน `tests/architectureBoundaries.test.ts`)

| Subsystem | โฟลเดอร์ | หน้าที่หลัก |
| :--- | :--- | :--- |
| **Tenancy & RLS** | `core/server/tenancy/`, `core/server/db/` | แยกข้อมูลลูกค้าแต่ละองค์กร/สาขาด้วย `tenantId` + PostgreSQL Row-Level Security (RLS) และ Migration Runner |
| **Auth, RBAC & Audit** | `core/server/rbac/`, `server/services/authService.js` | ระบบ Login (Scrypt), 2FA TOTP (RFC 6238), Force Change Password, Role/Permission Check และ ISO 27001 Audit Logging |
| **Entitlements & Registry** | `core/server/entitlements/`, `core/server/registry/` | เปิด/ปิดสิทธิ์โมดูลและ Connector ราย Tenant แบบ Runtime (`serverModuleRegistry`, `domainEventBus`) |
| **Template Engine** | `core/server/template-engine/`, `templates/` | สร้าง/อัปเกรด Tenant จาก YAML Template พร้อม Preload อัตโนมัติในโหมด On-Premise |
| **Dynamic Custom Fields & Labels** | `core/server/custom-fields/`, `core/server/labels/` | กำหนดฟิลด์เฉพาะธุรกิจ, Validation อัตโนมัติ, PDPA Redactor และคำศัพท์ UI ต่อ Tenant |
| **Core CRM & Omnichannel** | `server/routes/`, `server/services/` | จัดการ Customer 360, Service Case & SLA, LINE/Web Webhook, Canned Responses และ PDPA Consent/DSR |

---

### 2.2 Pluggable Industry Modules (`modules/`) & Templates (`templates/`)
โมดูลเฉพาะอุตสาหกรรมที่ทำงานเฉพาะเมื่อ Tenant ได้รับสิทธิ์ Entitlement:

| Module | โฟลเดอร์ | ธุรกิจเป้าหมาย | ความสามารถ |
| :--- | :--- | :--- | :--- |
| **Patient Profile** | `modules/patient-profile/` | Hospital | ข้อมูลผู้ป่วย (HN, กรุ๊ปเลือด, ประวัติแพ้ยา, Medical Access Policy) |
| **Appointment** | `modules/appointment/` | Hospital | ตารางแพทย์ จอง/เลื่อน/ยกเลิกนัดหมาย และแจ้งเตือนก่อนตรวจ |
| **Policy** | `modules/policy/` | Insurance | ทะเบียนกรมธรรม์ ตรวจสอบความคุ้มครอง และแจ้งเตือนต่ออายุ |
| **Claim** | `modules/claim/` | Insurance | รับแจ้งเคลมเบื้องต้น (FNOL), ตรวจเอกสารสินไหม, ติดตามอนุมัติ |
| **Credit Sales** | `modules/credit-sales/` | B2B Wholesale | วงเงินเครดิต, Aging ลูกหนี้, DSO และการอนุมัติเงื่อนไขเครดิต |
| **Order Tracking** | `modules/order-tracking/` | E-commerce / B2B | ติดตามคำสั่งซื้อและสถานะพัสดุ |
| **Industry Profiles** | `modules/industry-profiles/` | ทุกธุรกิจ | จัดเก็บและตรวจสอบ Schema โปรไฟล์เฉพาะอุตสาหกรรม |

**6 Industry Templates สำเร็จรูป (`templates/`)**: `hospital`, `insurance`, `b2b_wholesale`, `ecommerce`, `consumer_finance`, `support_fix`

---

### 2.3 AI Contact Center Suite (ครบทั้ง 6 โมดูลบน `/voice` & Global Call Bar)

| # | โมดูล | ตำแหน่งโค้ดหลัก | หน้าที่การทำงาน |
| :-: | :--- | :--- | :--- |
| **1** | **AI Voicebot for Inbound** (Smart Multilingual IVR) | `src/domain/telephony/voicebotIvrEngine.ts`, `src/components/telephony/VoicebotIvrPanel.tsx` | คัดกรองสายเข้า 4 ภาษา (TH/EN/RU/ZH), แยก Intent (นัดหมอ/ค่ารักษา/ยกเลิกนัด/ฉุกเฉิน ER), ทำ Self-Service หรือส่งเข้าคิวแผนก + ค้นหาข้อมูล HIS |
| **2** | **AI Agent Assist** (Real-time) | `src/components/telephony/VoiceAgentAssistDrawer.tsx`, `src/components/telephony/VoiceAssistDirectoryTab.tsx` | แนะนำคำตอบสดระหว่างคุยสาย, ค้นหาตารางแพทย์/แผนก, ตรวจสิทธิการรักษาเบื้องต้น, โอนสาย 3CX และสรุปจบสายอัตโนมัติ |
| **3** | **AI Call Summarization** | `src/components/telephony/CallSummaryDrawer.tsx`, `server/services/voiceAiService.js` | สรุปบทสนทนาเป็น Call Notes บันทึกเข้า CRM Timeline + สร้าง Hospital Call Checklist (นัดหมาย, แพทย์, วัน-เวลา, เรื่องต้องติดตาม) |
| **4** | **AI Sentiment Analysis + HOD Alert** | `src/domain/telephony/realtimeSentimentEngine.ts`, `src/components/telephony/SupervisorAlertBanner.tsx` | ตรวจจับความโกรธ/เครียด/กังวลแบบเรียลไทม์ และแสดงแถบแจ้งเตือน Supervisor/HOD ทันทีทุกหน้าในระบบ |
| **5** | **AI Call Quality Assurance (100%)** | `src/domain/telephony/callQaEngine.ts`, `src/components/telephony/CallQaDashboardPanel.tsx` | ประเมินคุณภาพทุกสายตามเกณฑ์ 5 ข้อ (0–100), จัดระดับ High/Medium/Low Risk + หน้า HOD Dashboard แยกสาขา (Phuket+Dibuk / Siriroj) |
| **6** | **AI Chatbot 24 ชม. + Context Bridge** | `src/domain/chatbot/hospitalChatbotEngine.ts`, `src/components/telephony/ChatbotContextBridgeCard.tsx` | จอง/ยกเลิกนัดแพทย์ & ตอบ FAQ 24 ชม. พร้อมซิงค์บริบทข้ามช่องทางไปแสดงใน AI Call Summary และ Agent Assist ลดการถามซ้ำ |

---

### 2.4 Pluggable Connectors (`connectors/`)

| Connector | ไฟล์หลัก | ความสามารถและกลไกป้องกัน |
| :--- | :--- | :--- |
| **`his-connector`** | `connectors/his-connector/manifest.js` | เชื่อมระบบ HIS (HL7 FHIR / REST) ค้นหาผู้ป่วยด้วย HN หรือเบอร์โทรแยกสาขา (Phuket+Dibuk / Siriroj) |
| **`insurance-core`** | `connectors/insurance-core/manifest.js` | เชื่อมระบบ Core ประกันภัยสำหรับตรวจสอบกรมธรรม์และเคลม |

---

### 2.5 In-Process AI Engine (`core/server/ai/`)
เดิม AI เป็น service แยก (`ai-hub/` port 4100 + connector + circuit breaker + embedded loopback) ซึ่งซับซ้อนเกินความจำเป็น ปัจจุบันเป็น **library ใน process เดียว** ที่มีทางเข้าทางเดียว:

- **`aiGateway`** (`core/server/ai/aiGateway.js`, instance: `server/services/aiGateway.js`): `respond()`, `respondJson()`, `knowledge.{ingest,list,remove,search}`, `getStatus()` — ไม่ throw คืน `{ ok, data } | { ok: false, reason }` ให้ผู้เรียกตัดสิน fallback เอง (KM → ข้อความสำรอง / ส่งต่อเจ้าหน้าที่)
- **`geminiClient`**: Gemini HTTP client ตัวเดียวในระบบ (บังคับด้วย architecture test) รองรับ key `AIza…` และ Vertex Express `AQ.…`, timeout, สลับรุ่นสำรองเมื่อ 404, JSON mode, embeddings
- **Key**: อ่านจาก Bot Settings ก่อน แล้วจึง `GEMINI_API_KEY` — **ไม่มีการเรียก Gemini จาก browser**
- **HTTP**: `/api/ai/status`, `/api/ai/test-chat`, `/api/ai/auto-reply`, `/api/ai/knowledge/*` (zod validation, ไม่รับ `baseUrl`/`apiKey` จาก client)
- **Business Packs**: core มีเฉพาะ `general`; industry packs อยู่ที่ `modules/ai-packs/` และ register ตอน startup (`hospital`, `fnb_steakboss`, `insurance`, `b2b_wholesale`)
- **Env**: `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_EMBED_MODEL`, `AI_PACK_ID` (ไม่บังคับ)
- **On-Prem LLM (Ollama/vLLM)**: ถอดออกแล้ว หากจำเป็นให้เพิ่ม adapter ตัวที่สองข้างหลัง gateway (โค้ดเดิมกู้คืนได้จาก commit `6a52f0c`)

---

## 3. ลำดับการทำงานหลัก (End-to-End Runtime Flows)

### Flow A: สายโทรเข้าโรงพยาบาลครบวงจร (AI Contact Center Lifecycle)

```mermaid
sequenceDiagram
    participant Caller as ผู้ป่วย (TH/EN/RU/ZH)
    participant IVR as AI Voicebot (Smart IVR)
    participant HIS as HIS Connector (FHIR)
    participant Agent as เจ้าหน้าที่ (Screen-Pop + AI Assist)
    participant HOD as Supervisor / HOD
    participant QA as Post-Call AI (Summary + QA 100%)

    Caller->>IVR: โทรเข้าและพูดความต้องการ (เช่น "นัดหมอหัวใจ")
    IVR->>HIS: ค้นหาประวัติ HN / แพ้ยาจากเบอร์โทร
    HIS-->>IVR: คืนข้อมูลผู้ป่วย (HN + แจ้งเตือนแพ้ยา)
    IVR->>Agent: ส่งสายเข้าคิวแผนก + เปิด Screen-Pop & บริบท Chatbot 24 ชม.
    Caller->>Agent: สนทนาสด (ถ้าตรวจพบอารมณ์โกรธ/เครียด)
    Agent-->>HOD: แจ้งเตือน SupervisorAlertBanner ทันที
    Agent->>QA: วางสาย (Auto Wrap-up)
    QA->>QA: สร้าง Call Notes + Call Checklist + ตรวจ QA 100%
    QA-->>HOD: ส่งสาย High Risk เข้าคิว HOD QA Dashboard
```

### Flow B: การทำงานของ AI Engine (In-Process, Single Gateway)

```mermaid
sequenceDiagram
    participant Caller as Bot Engine / Inbox / AI Copilot
    participant GW as aiGateway
    participant Fast as Fast-Path (<50ms)
    participant RAG as Hybrid RAG (tenant + pack)
    participant LLM as geminiClient

    Caller->>GW: respond({ message, history, packId, companyProfile, knowledgeItems })
    GW->>Fast: ตรวจ FAQ / Knowledge Base / Pack rules
    alt พบใน Fast-Path
        Fast-->>GW: ตอบกลับทันที (0 Tokens)
    else ไม่พบ (คำถามซับซ้อน)
        GW->>RAG: ค้นเอกสาร (best-effort)
        GW->>LLM: generate (timeout 7.5s)
        LLM-->>GW: คำตอบ + Token Usage
    end
    alt สำเร็จ
        GW-->>Caller: { ok: true, data }
    else Gemini ล่ม / timeout / ไม่ได้ตั้ง key
        GW-->>Caller: { ok: false, reason } → Caller ใช้ KM / ข้อความสำรอง
    end
```

---

## 4. โครงสร้างการ Deploy (Online Cloud vs On-Premise)

| มิติ | โหมด Cloud SaaS (Online วันนี้) | โหมด On-Premise (โรงพยาบาล / องค์กรในอนาคต) |
| :--- | :--- | :--- |
| **CB360 App** | 1 Docker Container (Multi-Tenant + PostgreSQL RLS) | Docker Image เดิม + ตั้ง `CB360_PRELOAD_TEMPLATE=hospital` (Single-Tenant DB) |
| **AI Engine** | อยู่ใน container เดียวกับ CB360 (ไม่มี service/port แยก) | เหมือนกัน — image เดียว ผ่าน `deploy/docker-compose.yml` |
| **LLM Engine** | Gemini (`GEMINI_MODEL`, ค่าเริ่มต้น `gemini-2.5-flash`) | Gemini (หากต้องการ On-Prem LLM ให้เพิ่ม adapter หลัง `aiGateway` — ไม่ต้องแก้ผู้เรียก) |
| **RAG Storage** | pgvector บน DB หลัก (ถ้าไม่มี extension → in-memory, เอกสารหายเมื่อ restart) | `pgvector/pgvector:pg16` ใน compose |
| **Boundary Guarantee** | ตรวจสอบอัตโนมัติด้วย `tests/architectureBoundaries.test.ts` (core ไม่ผูกอุตสาหกรรม, Gemini เรียกได้จาก `geminiClient.js` ที่เดียว) | เหมือนกัน |
