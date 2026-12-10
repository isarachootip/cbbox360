import { useState } from 'react';
import { useToast } from '../context/ToastContext';
import { fetchLineStatus, sendLineTestMessage } from '../services/lineConnectorApi';

const DEFAULT_TEST_UID = 'U615200d32ab43996e7f301b4fed1e976';
const DEFAULT_TEST_MESSAGE = 'ยินดีต้อนรับสู่ระบบ CusBox 360 CDP · เชื่อมต่อ LINE Messaging API สำเร็จ';

/** LINE webhook verification and push-message tester actions used inside the LINE config modal. */
export function useLineConnectorActions() {
  const { showToast } = useToast();
  const [testUid, setTestUid] = useState(DEFAULT_TEST_UID);
  const [testMessage, setTestMessage] = useState(DEFAULT_TEST_MESSAGE);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);

  const verifyWebhook = async () => {
    setIsVerifying(true);
    showToast('กำลังตรวจสอบการเชื่อมต่อ LINE Webhook...', 'info');
    try {
      const { ok, data } = await fetchLineStatus();
      if (ok && data?.status === 'connected') {
        showToast(`LINE Connected: ${data.botInfo?.displayName || 'OK'} (${data.botInfo?.basicId || ''})`, 'success');
      } else {
        showToast(`LINE Connection Issue: ${data?.error || data?.message || 'Error'}`, 'error');
      }
    } catch {
      showToast('ไม่สามารถเชื่อมต่อไปยังเซิร์ฟเวอร์ได้', 'error');
    } finally {
      setIsVerifying(false);
    }
  };

  const sendTestMessage = async () => {
    if (!testUid.trim()) return showToast('กรุณาระบุ LINE User ID (UID)', 'error');
    if (!testMessage.trim()) return showToast('กรุณากรอกข้อความทดสอบ', 'error');

    setIsSendingTest(true);
    try {
      const res = await sendLineTestMessage(testUid.trim(), testMessage.trim());
      if (res.ok) showToast('ส่งข้อความทดสอบไปยัง LINE UID สำเร็จ (200 OK)', 'success');
      else showToast(`ส่งข้อความล้มเหลว: ${res.error || 'LINE API error'}`, 'error');
    } catch {
      showToast('เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์', 'error');
    } finally {
      setIsSendingTest(false);
    }
  };

  return {
    testUid,
    setTestUid,
    testMessage,
    setTestMessage,
    isVerifying,
    isSendingTest,
    verifyWebhook,
    sendTestMessage,
  };
}

export type LineConnectorActions = ReturnType<typeof useLineConnectorActions>;
