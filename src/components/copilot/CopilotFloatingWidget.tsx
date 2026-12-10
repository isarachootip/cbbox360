/**
 * CopilotFloatingWidget.tsx — Persistent floating AI Voice & Chat Copilot mounted
 * inside AppLayout. Preserves live voice sessions across route navigation.
 */
import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useBot } from '../../context/BotContext';
import { CopilotTab } from '../../types/copilot';
import { useGeminiLiveCopilot } from '../../hooks/useGeminiLiveCopilot';
import { useCopilotChat } from '../../hooks/useCopilotChat';
import { CopilotPanelHeader } from './CopilotPanelHeader';
import { CopilotVoiceTab } from './CopilotVoiceTab';
import { CopilotChatTab } from './CopilotChatTab';
import { CopilotMinimizedBar } from './CopilotMinimizedBar';
import { CopilotFab } from './CopilotFab';

export const CopilotFloatingWidget: React.FC = () => {
  const { settings } = useBot();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [activeTab, setActiveTab] = useState<CopilotTab>('voice');

  const voice = useGeminiLiveCopilot(location.pathname);
  const chat = useCopilotChat(location.pathname);

  if (settings.aiCopilotWidgetEnabled === false) {
    return null;
  }

  const handleToggleOpen = () => {
    if (isOpen && !isMinimized) {
      if (voice.isLive) {
        setIsMinimized(true);
      } else {
        setIsOpen(false);
      }
      return;
    }
    setIsOpen(true);
    setIsMinimized(false);
  };

  const handleExpand = () => {
    setIsOpen(true);
    setIsMinimized(false);
    setActiveTab('voice');
  };

  const handleClose = () => {
    if (voice.isLive) {
      setIsMinimized(true);
    } else {
      setIsOpen(false);
    }
  };

  return (
    <div className="fixed right-4 bottom-5 z-40 flex flex-col items-end gap-3 pointer-events-none">
      {/* Main Floating Panel (mounted while open; hidden cleanly when minimized) */}
      {isOpen && !isMinimized && (
        <section
          aria-label="ผู้ช่วยอัจฉริยะ CB360 Copilot"
          className="pointer-events-auto w-[min(390px,calc(100vw-2rem))] h-[min(590px,calc(100dvh-7.5rem))] bg-white border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          <CopilotPanelHeader
            activeTab={activeTab}
            isLive={voice.isLive}
            onSelectTab={setActiveTab}
            onMinimize={() => setIsMinimized(true)}
            onClose={handleClose}
          />

          <div className={activeTab === 'voice' ? 'flex flex-col flex-1 min-h-0' : 'hidden'}>
            <CopilotVoiceTab
              status={voice.status}
              isLive={voice.isLive}
              micMode={voice.micMode}
              onChangeMicMode={voice.setMicMode}
              inputMode={voice.inputMode}
              onChangeInputMode={voice.setInputMode}
              audioLevel={voice.audioLevel}
              remainingSeconds={voice.remainingSeconds}
              messages={voice.messages}
              onSendText={(t) => void voice.sendTextInCall(t)}
              onReconnect={() => void voice.reconnect()}
              onHangUp={() => voice.endCall('hangup')}
            />
          </div>

          <div className={activeTab === 'chat' ? 'flex flex-col flex-1 min-h-0' : 'hidden'}>
            <CopilotChatTab
              messages={chat.messages}
              isSending={chat.isSending}
              onSend={(t) => void chat.sendMessage(t)}
              onClear={chat.clearHistory}
            />
          </div>
        </section>
      )}

      {/* Bottom Row: Minimized Live Bar + Floating Action Button */}
      <div className="pointer-events-auto flex items-center gap-2.5">
        {isMinimized && voice.isLive && (
          <CopilotMinimizedBar
            status={voice.status}
            micMode={voice.micMode}
            remainingSeconds={voice.remainingSeconds}
            onExpand={handleExpand}
            onHangUp={() => {
              voice.endCall('hangup');
              setIsMinimized(false);
              setIsOpen(false);
            }}
          />
        )}

        <CopilotFab
          isOpen={isOpen}
          isMinimized={isMinimized}
          activeTab={activeTab}
          isLive={voice.isLive}
          micMode={voice.micMode}
          isPttPressed={voice.isPttPressed}
          onToggleOpen={handleToggleOpen}
          onStartVoice={() => void voice.startCall(true)}
          onPttChange={voice.setPttActive}
        />
      </div>
    </div>
  );
};
