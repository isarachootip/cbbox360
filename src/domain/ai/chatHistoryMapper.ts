/**
 * chatHistoryMapper.ts — Maps Inbox chat messages to AI engine turns for auto-reply.
 * Pure domain helper: no I/O.
 */
import type { ChatMessage } from '../../types';
import type { AiTurn } from '../../types/aiEngine';

const MAX_PRIOR_TURNS = 20;

const isDialogueMessage = (m: ChatMessage): boolean =>
  (m.sender === 'customer' || m.sender === 'agent') && !m.isPrivateNote && !m.task && m.text.trim().length > 0;

export interface AutoReplyInput {
  message: string;
  history: AiTurn[];
}

/** Returns the latest customer message plus prior turns, or null if the customer is not waiting. */
export const buildAutoReplyHistory = (messages: ChatMessage[]): AutoReplyInput | null => {
  const dialogue = messages.filter(isDialogueMessage);
  const latest = dialogue[dialogue.length - 1];
  if (!latest || latest.sender !== 'customer') return null;

  const history = dialogue
    .slice(0, -1)
    .slice(-MAX_PRIOR_TURNS)
    .map<AiTurn>((m) => ({ role: m.sender === 'customer' ? 'user' : 'assistant', text: m.text.trim() }));

  return { message: latest.text.trim(), history };
};
