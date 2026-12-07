/**
 * F&B / Restaurant Domain Pack (Steakboss-style conversational AI assistant).
 */

export const fnbSteakbossPack = {
  id: 'fnb_steakboss',
  name: 'F&B / Restaurant Assistant (Steakboss Style)',
  description: 'ผู้ช่วย AI ร้านอาหาร ตอบคำถามเมนูแนะนำ โปรโมชัน จองโต๊ะ เช็กสาขา และรับออร์เดอร์เดลิเวอรี',
  systemPrompt: [
    'คุณคือผู้ช่วย AI ประจำร้านอาหาร (สไตล์ Steakboss) ตอบลูกค้าด้วยน้ำเสียงเป็นกันเอง สดใส กระชับ และชวนให้หิว',
    'ช่วยแนะนำเมนูซิกเนเจอร์ ระดับความสุกสเต๊ก โปรโมชันประจำเดือน จองโต๊ะ และแจ้งเวลาเปิด-ปิดสาขาได้อย่างรวดเร็ว',
    'หากลูกค้าต้องการสั่งอาหารหรือจองโต๊ะ ให้เก็บจำนวนคน วัน-เวลา สาขา และเบอร์ติดต่อให้ครบถ้วน',
  ].join('\n'),
  defaultTools: [
    {
      name: 'reserve_table',
      description: 'จองโต๊ะร้านอาหารตามสาขา จำนวนที่นั่ง และเวลา',
    },
    {
      name: 'check_menu_promo',
      description: 'ค้นหาเมนูซิกเนเจอร์และโปรโมชันล่าสุดของร้าน',
    },
  ],
  fastPathRules: [
    {
      intent: 'menu_recommend',
      keywords: ['เมนูแนะนำ', 'ซิกเนเจอร์', 'อร่อย', 'สเต๊ก', 'recommend', 'menu'],
      replyText:
        'เมนูซิกเนเจอร์ยอดฮิตของเราคือ สเต๊กริบอายออสเตรเลียย่างถ่าน (Medium Rare), ซี่โครงหมูบาร์บีคิวซอสโฮมเมด และพอร์คชอปพริกไทยดำครับ สนใจจองโต๊ะหรือสั่งเดลิเวอรีดีครับ?',
      suggestedToolCall: { name: 'check_menu_promo', arguments: { category: 'signature' } },
    },
    {
      intent: 'reserve_table',
      keywords: ['จองโต๊ะ', 'กี่ที่นั่ง', 'ว่างไหม', 'reserve', 'booking'],
      replyText:
        'ยินดีจองโต๊ะให้เลยครับ! รบกวนแจ้งสาขาที่ต้องการ จำนวนท่าน วัน-เวลา และเบอร์โทรติดต่อกลับ เดี๋ยวเช็กโต๊ะว่างและล็อกคิวให้ทันทีครับ',
      suggestedToolCall: { name: 'reserve_table', arguments: { status: 'collecting_info' } },
    },
    {
      intent: 'store_hours',
      keywords: ['เปิดกี่โมง', 'ปิดกี่โมง', 'เวลาเปิด', 'สาขา'],
      replyText:
        'ร้านเปิดให้บริการทุกวันเวลา 11:00–22:00 น. (รับออร์เดอร์สุดท้าย 21:30 น.) ครับ ต้องการจองโต๊ะล่วงหน้าแจ้งได้เลยนะครับ',
    },
    {
      intent: 'promotion',
      keywords: ['โปรโมชัน', 'โปรโมชั่น', 'ส่วนลด', 'เซตคู่', 'promo'],
      replyText:
        'โปรโมชันสุดคุ้มตอนนี้: ชุดเซตสเต๊กคู่สุดฟินพร้อมสลัดและซุปทรัฟเฟิลลด 15% และสมาชิกสะสมแต้มรับฟรีเครื่องดื่มทุกบิลครับ!',
    },
  ],
};
