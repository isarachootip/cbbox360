/**
 * aiEngineSamples.ts — Demo prompts and sample RAG documents per AI business pack.
 */

export const SAMPLE_MESSAGES: Record<string, string> = {
  general: 'บริษัทติดต่อได้ช่องทางไหนบ้างครับ',
  hospital: 'แพ็กเกจตรวจสุขภาพหัวใจราคาเท่าไร',
  fnb_steakboss: 'เนื้อวากิวริบอายราคาเท่าไร แพ้นมวัวทานได้ไหม',
  insurance: 'ต้องการแจ้งเคลมอุบัติเหตุค่ะ',
  b2b_wholesale: 'ขอใบเสนอราคาเครื่องพิมพ์ 5 เครื่องครับ',
};

export const SAMPLE_DOCS: Record<string, { title: string; content: string }> = {
  hospital: {
    title: 'แพ็กเกจตรวจสุขภาพหัวใจ 2026 (Phuket + Siriroj)',
    content:
      'แพ็กเกจตรวจสุขภาพหัวใจ Executive Heart Checkup ราคา 9,900 บาท ครอบคลุมการตรวจคลื่นไฟฟ้าหัวใจ EKG, เดินสายพาน EST, อัลตราซาวด์หัวใจ Echo และตรวจไขมันในเลือด แนะนำให้งดน้ำและอาหารอย่างน้อย 8 ชั่วโมงก่อนตรวจ สามารถใช้สิทธิ์คู่สัญญาองค์กรรับส่วนลดเพิ่ม 10%',
  },
  fnb_steakboss: {
    title: 'คู่มือเมนูพรีเมียมและวัตถุดิบ Steakboss',
    content:
      'เนื้อวากิวออสเตรเลีย MB6+ ริบอาย 300 กรัม ราคา 1,290 บาท ย่างด้วยถ่านไม้โกงกาง แนะนำความสุกระดับ Medium Rare เสิร์ฟพร้อมซอสไวน์แดงและมันบดทรัฟเฟิล สำหรับผู้แพ้นมวัวสามารถแจ้งเปลี่ยนมันบดเป็นสลัดร็อกเก็ตน้ำมันมะกอกได้ฟรี',
  },
};

export const getSampleMessage = (packId: string): string => SAMPLE_MESSAGES[packId] || SAMPLE_MESSAGES.general;
