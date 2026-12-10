import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../../common/Modal';
import { useToast } from '../../../context/ToastContext';
import type { ConnectorConfig } from '../../../types';
import { LINE_CONNECTOR_ID, THREE_CX_CONNECTOR_ID, formatLineAccountName } from '../../../domain/connectors/connectorRules';
import { saveLineConnector } from '../../../services/lineConnectorApi';
import { ThreeCxConfigPanel } from '../ThreeCxConfigPanel';
import { LineConfigTabs } from './LineConfigTabs';
import { GenericConnectorForm } from './GenericConnectorForm';

interface ConnectorConfigModalProps {
  connector: ConnectorConfig;
  onClose: () => void;
  onSaved: (updated: ConnectorConfig) => void;
  onCopyUrl: (url: string) => void;
}

/** Connector configuration modal: LINE OA (multi-tab, server-verified), 3CX, or generic connector. */
export const ConnectorConfigModal: React.FC<ConnectorConfigModalProps> = ({ connector, onClose, onSaved, onCopyUrl }) => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [form, setForm] = useState<ConnectorConfig>(() => JSON.parse(JSON.stringify(connector)) as ConnectorConfig);
  const [isSaving, setIsSaving] = useState(false);
  const isLine = form.id === LINE_CONNECTOR_ID;

  const patchForm = (patch: Partial<ConnectorConfig>) => setForm((prev) => ({ ...prev, ...patch }));
  const toggleFeature = (key: string) =>
    setForm((prev) => ({
      ...prev,
      features: prev.features.map((f) => (f.key === key ? { ...f, enabled: !f.enabled } : f)),
    }));

  /** Returns true when the LINE credentials were verified and saved server-side. */
  const saveLineToServer = async (): Promise<boolean> => {
    setIsSaving(true);
    try {
      const { ok, data } = await saveLineConnector({
        accessToken: form.accessToken || '',
        appId: form.appId,
        appSecret: form.appSecret,
        basicId: form.basicId || form.accountId,
      });
      if (ok && data?.status === 'connected') {
        showToast(data.message || 'บันทึกการตั้งค่าและเชื่อมต่อ LINE สำเร็จ', 'success');
        onSaved({ ...form, status: 'connected', accountName: formatLineAccountName(data.botInfo, form.accountName) });
        return true;
      }
      showToast(data?.message || data?.error || 'การเชื่อมต่อ LINE ไม่ถูกต้อง', 'error');
    } catch (err) {
      console.error('Save connector error:', err);
      showToast('เกิดข้อผิดพลาดในการบันทึกไปยังเซิร์ฟเวอร์', 'error');
    } finally {
      setIsSaving(false);
    }
    return false;
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLine && form.accessToken && (await saveLineToServer())) {
      onClose();
      return;
    }
    onSaved(form);
    showToast(`บันทึกการตั้งค่า ${form.name} สำเร็จ`, 'success');
    onClose();
  };

  const testScreenPop = (samplePhone: string, sampleExt: string) => {
    onClose();
    const params = new URLSearchParams();
    params.set('number', samplePhone);
    if (sampleExt) params.set('ext', sampleExt);
    params.set('callId', `3cx-${Math.floor(10000 + Math.random() * 90000)}`);
    navigate(`/crm?${params.toString()}`);
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={isLine ? 'ตั้งค่า LINE Official Account & Messaging API' : `ตั้งค่า ${form.name}`}
      maxWidth={isLine ? 'xl' : 'lg'}
      footer={
        <>
          <button
            onClick={onClose}
            className="px-4 py-2 border border-border rounded-lg text-xs font-medium hover:bg-white transition-colors"
          >
            ยกเลิก
          </button>
          <button
            disabled={isSaving}
            onClick={() => void handleSave()}
            className={`px-4 py-2 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors ${
              isLine ? 'bg-[#06C755] hover:bg-[#05b34c]' : 'bg-brand hover:bg-brand-hover'
            } ${isSaving ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isSaving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
          </button>
        </>
      }
    >
      {isLine ? (
        <LineConfigTabs form={form} onChange={patchForm} onToggleFeature={toggleFeature} onCopyUrl={onCopyUrl} />
      ) : form.id === THREE_CX_CONNECTOR_ID ? (
        <ThreeCxConfigPanel
          editForm={form}
          onChange={setForm}
          onToggleFeature={toggleFeature}
          onCopyUrl={onCopyUrl}
          onTestScreenPop={testScreenPop}
        />
      ) : (
        <GenericConnectorForm
          form={form}
          onChange={patchForm}
          onToggleFeature={toggleFeature}
          onCopyUrl={onCopyUrl}
          onSubmit={(e) => void handleSave(e)}
        />
      )}
    </Modal>
  );
};
