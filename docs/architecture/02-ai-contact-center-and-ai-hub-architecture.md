# CusBox360 (CB360) & Standalone AI Hub — System Architecture

> **รูปแบบสถาปัตยกรรม**: **Modular Monolith Core (`CB360`) + Pluggable Industry Modules & Connectors + Standalone Multi-Business AI Service (`ai-hub/`)**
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
    end

    subgraph Connectors["5. Pluggable Connectors Layer (connectors/)"]
        C_AI["ai-hub Connector (8s Timeout + Circuit Breaker + Fallback)"]
        C_HIS["his-connector (HL7 FHIR Multi-Site: Phuket+Dibuk / Siriroj)"]
        C_INS["insurance-core Connector"]
    end

    subgraph AIHub["6. Standalone AI Hub Service (ai-hub/ · Port 4100 · Zero CB360 Imports)"]
        H_AUTH["X-AI-Hub-Key Auth + Rate Limit + Token Quota"]
        H_PACK["Business Domain Packs (hospital | fnb_steakboss | insurance | b2b_wholesale)"]
        H_FAST["Fast-Path Rule & KM Engine (<50ms · 0 Tokens)"]
        H_LLM["LLM Provider Adapter (Online: Gemini | On-Prem: Ollama/vLLM Gemma/Typhoon)"]
        H_METER["Tenant Usage & Token Metering Ledger"]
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

    C_AI --> H_AUTH
    EXT -->|"REST / SSE + API Key"| H_AUTH
    H_AUTH --> H_PACK --> H_FAST
    H_FAST -->|"Miss / Complex"| H_LLM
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
| **`ai-hub`** | `connectors/ai-hub/manifest.js` | เชื่อม CB360 เข้ากับ Standalone `ai-hub/` พร้อม **8s Timeout + Circuit Breaker** (ล้มเหลว 3 ครั้ง → เปิด Circuit 30 วิ สลับกลับ Rule/KM Bot อัตโนมัติ) |
| **`his-connector`** | `connectors/his-connector/manifest.js` | เชื่อมระบบ HIS (HL7 FHIR / REST) ค้นหาผู้ป่วยด้วย HN หรือเบอร์โทรแยกสาขา (Phuket+Dibuk / Siriroj) |
| **`insurance-core`** | `connectors/insurance-core/manifest.js` | เชื่อมระบบ Core ประกันภัยสำหรับตรวจสอบกรมธรรม์และเคลม |

---

### 2.5 Standalone Multi-Business AI Hub Service (`ai-hub/` · Port 4100)
ออกแบบให้ **แยกขาด 100% จาก CB360** (สามารถรันเป็น Container แยกหรือแยก Repo เพื่อขายเป็น Add-on / Standalone SKU ได้ทันที):

- **API Endpoints**: `GET /health`, `GET /v1/packs`, `POST /v1/chat/respond`, `POST /v1/chat/stream` (SSE), `GET /v1/usage`
- **Multi-Tenant Auth & Metering**: `X-AI-Hub-Key`, `allowedPacks` isolation, Per-minute Rate Limit, Monthly Token Quota และ Usage Ledger
- **4 Business Domain Packs (`ai-hub/src/packs/`)**:
  - `hospital` (โรงพยาบาล — กฎความปลอดภัยทางการแพทย์ + จองนัด + ฉุกเฉิน)
  - `fnb_steakboss` (ร้านอาหารสไตล์ Steakboss — เมนูแนะนำ, โปรโมชัน, จองโต๊ะ, เวลาเปิด-ปิด)
  - `insurance` (ประกันภัย — แจ้งเคลม FNOL, ต่ออายุกรมธรรม์)
  - `b2b_wholesale` (ขายส่ง B2B — ใบเสนอราคา, ติดตามพัสดุ)
- **LLM Provider Adapter (`ai-hub/src/providers/`)**:
  - **Online Cloud**: `gemini` (`gemini-2.5-flash`)
  - **On-Premise / VPS GPU**: `openai_compatible` (เชื่อม **Ollama / vLLM** รัน **Gemma 3 / Typhoon 2 / Qwen 2.5**)
  - **Offline / Test**: `deterministic`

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

### Flow B: การทำงานของ AI Hub Plugin (Multi-Business & Online/On-Premise)

```mermaid
sequenceDiagram
    participant Host as Host App (CB360 / Steakboss / App ลูกค้า)
    participant Conn as Connector (Timeout 8s + Circuit Breaker)
    participant Hub as ai-hub/ (Port 4100)
    participant Fast as Fast-Path (<50ms)
    participant LLM as Provider Adapter (Gemini Online หรือ Gemma On-Prem)

    Host->>Conn: ส่งข้อความ + packId + customerContext
    alt Circuit Breaker เปิดอยู่ หรือ AI Hub ล่ม
        Conn-->>Host: ส่งสัญญาณ Fallback ทันที (สลับใช้ Rule/KM Bot ไม่ค้าง)
    else ปกติ
        Conn->>Hub: POST /v1/chat/respond (X-AI-Hub-Key)
        Hub->>Fast: ตรวจ FAQ / Knowledge Base
        alt พบใน Fast-Path
            Fast-->>Hub: ตอบกลับทันที (<50ms · 0 Tokens)
        else ไม่พบ (คำถามซับซ้อน)
            Hub->>LLM: เรียก Gemini (Online) หรือ Ollama/vLLM (On-Prem)
            LLM-->>Hub: คำตอบ + Token Usage
        end
        Hub->>Hub: บันทึก Usage Ledger ต่อ Tenant
        Hub-->>Host: คืนคำตอบ + latencyMs + usage
    end
```

---

## 4. โครงสร้างการ Deploy (Online Cloud vs On-Premise)

| มิติ | โหมด Cloud SaaS (Online วันนี้) | โหมด On-Premise (โรงพยาบาล / องค์กรในอนาคต) |
| :--- | :--- | :--- |
| **CB360 App** | 1 Docker Container (Multi-Tenant + PostgreSQL RLS) | Docker Image เดิม + ตั้ง `CB360_PRELOAD_TEMPLATE=hospital` (Single-Tenant DB) |
| **AI Hub Service** | `ai-hub/Dockerfile` รันแยกพอร์ต `4100` (ให้บริการได้ทั้ง CB360, Steakboss และลูกค้าภายนอก) | `ai-hub/Dockerfile` ตัวเดิม รันในวง LAN คู่กับ CB360 ผ่าน `deploy/docker-compose.yml` |
| **LLM Engine** | `AI_HUB_PROVIDER=gemini` (Gemini 2.5 Flash) | `AI_HUB_PROVIDER=openai_compatible` ชี้ไปที่ **Ollama / vLLM** (Gemma 3 / Typhoon 2 บน GPU Server ในองค์กร — ข้อมูลไม่หลุดออกนอกวง LAN) |
| **Boundary Guarantee** | ตรวจสอบอัตโนมัติทุกครั้งด้วย `tests/architectureBoundaries.test.ts` (78 test files / 399 tests) | Zero code rewrite เมื่อเปลี่ยนจาก Online เป็น On-Premise |
