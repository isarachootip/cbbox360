import type { HospitalCallPreset } from '../types';

export const HOSPITAL_CALL_PRESETS: readonly HospitalCallPreset[] = [
  {
    id: 'preset-phuket-cardio',
    title: 'นัดหมายแพทย์ศูนย์หัวใจ (ผ่านเกณฑ์ QA 100%)',
    subtitle: 'Bangkok Hospital Phuket + Dibuk · ศูนย์หัวใจ',
    siteId: 'phuket_dibuk',
    department: 'ศูนย์หัวใจ (Heart Center)',
    callerPhone: '081-234-5678',
    callerName: 'คุณสมชาย ใจดี',
    agentName: 'วิภา ส.',
    durationFormatted: '03:42',
    transcript: [
      {
        speaker: 'agent',
        timestamp: '00:02',
        text: 'สวัสดีค่ะ โรงพยาบาลกรุงเทพภูเก็ต ยินดีให้บริการค่ะ วิภา รับสายค่ะ ไม่ทราบว่าต้องการให้ดูแลเรื่องใดคะ',
      },
      {
        speaker: 'caller',
        timestamp: '00:10',
        text: 'สวัสดีครับ อยากขอนัดตรวจสุขภาพหัวใจกับ นพ.กิตติพงศ์ พรุ่งนี้ช่วงเช้าครับ',
      },
      {
        speaker: 'agent',
        timestamp: '00:18',
        text: 'ยินดีค่ะ ขออนุญาตขอทราบชื่อ-สกุล และวันเดือนปีเกิด หรือเลข HN เพื่อยืนยันตัวตนและตรวจสอบประวัติในระบบนะคะ',
      },
      {
        speaker: 'caller',
        timestamp: '00:29',
        text: 'สมชาย ใจดี เกิด 15 พฤษภาคม 2520 ใช้ประกันสุขภาพ AIA ครับ',
      },
      {
        speaker: 'agent',
        timestamp: '00:45',
        text: 'ขอบคุณค่ะคุณสมชาย ตรวจสอบแล้ว นพ.กิตติพงศ์ ออกตรวจศูนย์หัวใจพรุ่งนี้เวลา 09:30 น. ใช้สิทธิประกันสุขภาพ AIA ได้ค่ะ ขอทวนนัดหมายเป็นพรุ่งนี้ เวลา 09:30 น. ที่ศูนย์หัวใจ ชั้น 3 นะคะ เดี๋ยวระบบส่ง SMS ยืนยันนัดและเอกสารที่ต้องเตรียมให้เรียบร้อยค่ะ',
      },
      {
        speaker: 'caller',
        timestamp: '01:08',
        text: 'ขอบคุณมากครับ สะดวกมากเลย',
      },
    ],
  },
  {
    id: 'preset-siriroj-ortho',
    title: 'สอบถามค่ารักษา & สิทธิประกัน (Medium Risk)',
    subtitle: 'Bangkok Hospital Siriroj · ศูนย์กระดูกและข้อ',
    siteId: 'siriroj',
    department: 'ศูนย์กระดูกและข้อ (Orthopedics)',
    callerPhone: '089-876-5432',
    callerName: 'คุณนภัสวรรณ ศรีสุข',
    agentName: 'กานดา พ.',
    durationFormatted: '04:15',
    transcript: [
      {
        speaker: 'agent',
        timestamp: '00:03',
        text: 'สวัสดีค่ะ โรงพยาบาลกรุงเทพสิริโรจน์ ยินดีให้บริการค่ะ',
      },
      {
        speaker: 'caller',
        timestamp: '00:11',
        text: 'สวัสดีค่ะ กังวลเรื่องค่ารักษาผ่าตัดเข่ากับ พญ.สุกัญญา กลัวจะแพงเกินวงเงินประกันสุขภาพค่ะ',
      },
      {
        speaker: 'agent',
        timestamp: '00:24',
        text: 'เข้าใจความกังวลของคุณลูกค้าเลยค่ะ ขอทราบชื่อ-สกุล และวันเกิดเพื่อตรวจสอบประวัติ HN และสิทธิประกันสุขภาพเบื้องต้นให้นะคะ',
      },
      {
        speaker: 'caller',
        timestamp: '00:36',
        text: 'นภัสวรรณ ศรีสุข เกิด 8 มีนาคม 2528 มีประกันสุขภาพ Bupa ค่ะ',
      },
      {
        speaker: 'agent',
        timestamp: '00:55',
        text: 'เบื้องต้นแพ็กเกจศูนย์กระดูกและข้ออยู่ที่ประมาณ 120,000 บาท สามารถยื่น Pre-authorization กับประกัน Bupa ล่วงหน้าได้ค่ะ',
      },
      {
        speaker: 'caller',
        timestamp: '01:12',
        text: 'โอเคค่ะ เดี๋ยวขอลองคุยกับครอบครัวก่อนแล้วจะโทรมาอีกทีนะคะ',
      },
    ],
  },
  {
    id: 'preset-phuket-complaint',
    title: 'สายร้องเรียนรอผลตรวจนาน (High Risk — รอ HOD ตรวจ)',
    subtitle: 'Bangkok Hospital Phuket + Dibuk · แผนกผู้ป่วยนอก (OPD)',
    siteId: 'phuket_dibuk',
    department: 'แผนกผู้ป่วยนอก (OPD)',
    callerPhone: '086-555-9012',
    callerName: 'คุณธนกร พงษ์ไพศาล',
    agentName: 'ธนพล ก.',
    durationFormatted: '05:18',
    transcript: [
      {
        speaker: 'agent',
        timestamp: '00:04',
        text: 'ฮัลโหลครับ แผนก OPD รับสายครับ',
      },
      {
        speaker: 'caller',
        timestamp: '00:10',
        text: 'รอนานมากแล้วนะครับ นี่แย่มาก โทรตามผลตรวจเลือดตั้งแต่เช้ายังไม่มีใครติดต่อกลับ ผมไม่พอใจมาก อยากคุยกับหัวหน้าแผนก!',
      },
      {
        speaker: 'agent',
        timestamp: '00:25',
        text: 'เอ่อ ตอนนี้คนไข้เยอะมากครับ ยังไม่ทราบเหมือนกันว่าผลออกหรือยัง รอไปก่อนนะครับ',
      },
      {
        speaker: 'caller',
        timestamp: '00:40',
        text: 'พูดแบบนี้ได้ยังไง ผมจะร้องเรียนโรงพยาบาลให้ถึงที่สุด!',
      },
      {
        speaker: 'agent',
        timestamp: '00:50',
        text: 'ครับ เดี๋ยวถ้ามีข้อมูลจะแจ้งอีกทีครับ',
      },
    ],
  },
];
