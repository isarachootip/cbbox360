/**
 * Insurance & B2B Wholesale Domain Packs for multi-business ai-hub serving.
 */

export const insurancePack = {
  id: 'insurance',
  name: 'Insurance Policy & Claims Assistant',
  description: 'ผู้ช่วย AI ธุรกิจประกันภัย ตรวจสอบความคุ้มครอง รับแจ้งเคลม (FNOL) และแจ้งเตือนต่ออายุกรมธรรม์',
  systemPrompt: [
    'คุณคือผู้ช่วย AI ฝ่ายบริการลูกค้าธุรกิจประกันภัย ตอบคำถามอย่างแม่นยำ โปร่งใส และสุภาพ',
    'ช่วยแนะนำเอกสารเคลม ขั้นตอนการแจ้งอุบัติเหตุ/สุขภาพ (FNOL) และการต่ออายุกรมธรรม์โดยไม่รับปากผลอนุมัติสินไหมแทนฝ่ายพิจารณา',
  ].join('\n'),
  defaultTools: [
    { name: 'lookup_policy', description: 'ตรวจสอบสถานะกรมธรรม์และความคุ้มครอง' },
    { name: 'create_claim_fnol', description: 'เปิดเรื่องแจ้งเคลมเบื้องต้น' },
  ],
  fastPathRules: [
    {
      intent: 'claim_fnol',
      keywords: ['เคลม', 'แจ้งอุบัติเหตุ', 'สินไหม', 'claim', 'fnol'],
      replyText:
        'ยินดีรับเรื่องแจ้งเคลมเบื้องต้นให้ค่ะ รบกวนแจ้งเลขกรมธรรม์ ชื่อ-สกุลผู้เอาประกัน และวันเกิดเหตุ เพื่อให้เจ้าหน้าที่สินไหมตรวจสอบและส่งรายการเอกสารที่ต้องใช้ให้นะคะ',
      suggestedToolCall: { name: 'create_claim_fnol', arguments: { stage: 'intake' } },
    },
    {
      intent: 'policy_renewal',
      keywords: ['ต่ออายุ', 'เบี้ยประกัน', 'กรมธรรม์', 'renew'],
      replyText:
        'สามารถตรวจสอบยอดเบี้ยต่ออายุและส่วนลดประวัติดีได้ทันทีค่ะ รบกวนแจ้งเลขกรมธรรม์หรือหมายเลขทะเบียน/บัตรประชาชน 4 ตัวท้ายเพื่อเช็กข้อมูลให้นะคะ',
    },
  ],
};

export const b2bWholesalePack = {
  id: 'b2b_wholesale',
  name: 'B2B Wholesale & Credit Sales Assistant',
  description: 'ผู้ช่วย AI ธุรกิจขายส่ง B2B รับขอใบเสนอราคา ติดตามพัสดุ และตรวจสอบเงื่อนไขเครดิตเทอม',
  systemPrompt: [
    'คุณคือผู้ช่วย AI ฝ่ายขายและบริการลูกค้า B2B ตอบคำถามชัดเจน รวดเร็ว รองรับการขอใบเสนอราคา เช็กสถานะจัดส่ง และเงื่อนไขเครดิตองค์กร',
  ].join('\n'),
  defaultTools: [
    { name: 'request_quotation', description: 'สร้างคำขอใบเสนอราคาและส่งต่อฝ่ายขาย' },
    { name: 'track_shipment', description: 'ตรวจสอบสถานะคำสั่งซื้อและเลขพัสดุ' },
  ],
  fastPathRules: [
    {
      intent: 'quotation',
      keywords: ['ใบเสนอราคา', 'ราคาส่ง', 'สั่งซื้อจำนวนมาก', 'quotation', 'quote'],
      replyText:
        'ยินดีจัดทำใบเสนอราคาให้ครับ รบกวนแจ้งรุ่นสินค้า จำนวนที่ต้องการ ชื่อบริษัท และอีเมลรับเอกสาร เพื่อให้ฝ่ายขายส่งใบเสนอราคาภายในวันนี้ครับ',
      suggestedToolCall: { name: 'request_quotation', arguments: { stage: 'collect_spec' } },
    },
    {
      intent: 'order_tracking',
      keywords: ['เลขพัสดุ', 'ติดตามสินค้า', 'ส่งของ', 'tracking'],
      replyText:
        'ยินดีตรวจสอบสถานะการจัดส่งให้ครับ รบกวนแจ้งเลขที่ใบสั่งซื้อ (SO) หรือชื่อบริษัท เพื่อให้ระบบเช็กสถานะล่าสุดให้ทันทีครับ',
    },
  ],
};
