import { useState, useEffect, useRef, useCallback } from 'react';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import { ChatMessage } from '../types';
import { fetchChatMessages, sendChatMessage } from '../api/incidents';

// ─── Styled Components ────────────────────────────────────────────────────────

const ChatWrapper = styled.div`
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const ChatHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: ${({ theme }) => `${theme.spacing.md} ${theme.spacing.lg}`};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`;

const ChatHeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const ChatIcon = styled.span`
  font-size: 1rem;
`;

const ChatTitle = styled.h3`
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: ${({ theme }) => theme.colors.textMuted};
`;

const AiLabel = styled.span`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  font-weight: 600;
  padding: 2px 8px;
  background: rgba(99, 102, 241, 0.12);
  border: 1px solid rgba(99, 102, 241, 0.25);
  border-radius: ${({ theme }) => theme.borderRadius.full};
  color: ${({ theme }) => theme.colors.primary};
`;

const ClearButton = styled.button`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  background: none;
  border: none;
  cursor: pointer;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  transition: color 0.15s;

  &:hover {
    color: ${({ theme }) => theme.colors.textSecondary};
  }
`;

const MessageList = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: ${({ theme }) => theme.spacing.lg};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
  max-height: 420px;
  min-height: 160px;

  &::-webkit-scrollbar {
    width: 4px;
  }
  &::-webkit-scrollbar-thumb {
    background: ${({ theme }) => theme.colors.border};
    border-radius: 2px;
  }
`;

const EmptyChat = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.xl};
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  text-align: center;
  min-height: 160px;
`;

const Bubble = styled(motion.div)<{ $role: 'user' | 'assistant' }>`
  display: flex;
  flex-direction: column;
  align-items: ${({ $role }) => ($role === 'user' ? 'flex-end' : 'flex-start')};
`;

const BubbleContent = styled.div<{ $role: 'user' | 'assistant' }>`
  max-width: 85%;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  border-radius: ${({ theme, $role }) =>
    $role === 'user'
      ? `${theme.borderRadius.lg} ${theme.borderRadius.lg} ${theme.borderRadius.sm} ${theme.borderRadius.lg}`
      : `${theme.borderRadius.lg} ${theme.borderRadius.lg} ${theme.borderRadius.lg} ${theme.borderRadius.sm}`};
  background: ${({ theme, $role }) =>
    $role === 'user' ? theme.gradients.primary : theme.colors.surfaceElevated};
  border: ${({ theme, $role }) =>
    $role === 'user' ? 'none' : `1px solid ${theme.colors.border}`};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  line-height: 1.65;
  color: ${({ theme }) => theme.colors.text};
  word-break: break-word;
  white-space: pre-wrap;
`;

const BubbleTime = styled.span`
  font-size: 0.65rem;
  color: ${({ theme }) => theme.colors.textMuted};
  margin-top: 3px;
  padding: 0 4px;
`;

const TypingIndicator = styled(motion.div)`
  display: flex;
  align-items: center;
  gap: 4px;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  background: ${({ theme }) => theme.colors.surfaceElevated};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) =>
    `${theme.borderRadius.lg} ${theme.borderRadius.lg} ${theme.borderRadius.lg} ${theme.borderRadius.sm}`};
  width: fit-content;
`;

const TypingDot = styled(motion.span)`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.textMuted};
  display: block;
`;

const InputRow = styled.form`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.md};
  border-top: 1px solid ${({ theme }) => theme.colors.border};
`;

const ChatInput = styled.input`
  flex: 1;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  background: ${({ theme }) => theme.colors.surfaceElevated};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;

  &::placeholder {
    color: ${({ theme }) => theme.colors.textMuted};
  }

  &:focus {
    border-color: ${({ theme }) => theme.colors.primary};
    box-shadow: 0 0 0 3px ${({ theme }) => theme.colors.primaryGlow};
  }

  &:disabled {
    opacity: 0.5;
  }
`;

const SendButton = styled(motion.button)<{ disabled: boolean }>`
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  background: ${({ theme, disabled }) => (disabled ? theme.colors.border : theme.gradients.primary)};
  color: white;
  border: none;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 600;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  cursor: ${({ disabled }) => (disabled ? 'not-allowed' : 'pointer')};
  opacity: ${({ disabled }) => (disabled ? 0.5 : 1)};
  white-space: nowrap;
  transition: box-shadow 0.2s;

  &:hover:not(:disabled) {
    box-shadow: ${({ theme }) => theme.shadows.glow};
  }
`;

const SuggestedQuestions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: ${({ theme }) => `0 ${theme.spacing.lg} ${theme.spacing.md}`};
`;

const SuggestedPill = styled.button`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  padding: 4px 10px;
  background: ${({ theme }) => theme.colors.surfaceElevated};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.full};
  color: ${({ theme }) => theme.colors.textSecondary};
  cursor: pointer;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  transition: all 0.15s;

  &:hover {
    border-color: ${({ theme }) => theme.colors.primary};
    color: ${({ theme }) => theme.colors.primary};
    background: ${({ theme }) => theme.colors.primaryGlow};
  }
`;

const ErrorText = styled.div`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  color: ${({ theme }) => theme.colors.error};
  padding: ${({ theme }) => `0 ${theme.spacing.lg} ${theme.spacing.sm}`};
`;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const SUGGESTED = [
  'What caused this incident?',
  'How do I prevent this in the future?',
  'Which service should I fix first?',
  'What monitoring should I add?',
];

const dotVariants = {
  animate: (i: number) => ({
    y: [0, -4, 0],
    transition: { duration: 0.6, delay: i * 0.15, repeat: Infinity },
  }),
};

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

interface IncidentChatProps {
  incidentId: string;
}

export default function IncidentChat({ incidentId }: IncidentChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Load existing history
  useEffect(() => {
    fetchChatMessages(incidentId)
      .then(setMessages)
      .catch(() => {}); // silently ignore load errors
  }, [incidentId]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSend = useCallback(
    async (text: string) => {
      const msg = text.trim();
      if (!msg || sending) return;
      setInput('');
      setError(null);
      setSending(true);

      // Optimistic user message
      const tempUser: ChatMessage = {
        id: 'temp-' + Date.now(),
        incidentId,
        role: 'user',
        content: msg,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, tempUser]);

      try {
        const { userMessage, assistantMessage } = await sendChatMessage(incidentId, msg);
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== tempUser.id),
          userMessage,
          assistantMessage,
        ]);
      } catch (err) {
        setMessages((prev) => prev.filter((m) => m.id !== tempUser.id));
        setError(err instanceof Error ? err.message : 'Failed to send message');
      } finally {
        setSending(false);
      }
    },
    [incidentId, sending]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(input);
  };

  return (
    <ChatWrapper>
      <ChatHeader>
        <ChatHeaderLeft>
          <ChatIcon>🤖</ChatIcon>
          <ChatTitle>AI Assistant</ChatTitle>
          <AiLabel>Gemini</AiLabel>
        </ChatHeaderLeft>
        {messages.length > 0 && (
          <ClearButton onClick={() => setMessages([])}>Clear chat</ClearButton>
        )}
      </ChatHeader>

      {messages.length === 0 ? (
        <EmptyChat>
          <span style={{ fontSize: '2rem', opacity: 0.4 }}>💬</span>
          <span>Ask anything about this incident</span>
        </EmptyChat>
      ) : (
        <MessageList>
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <Bubble
                key={msg.id}
                $role={msg.role}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <BubbleContent $role={msg.role}>{msg.content}</BubbleContent>
                <BubbleTime>{formatTime(msg.createdAt)}</BubbleTime>
              </Bubble>
            ))}

            {sending && (
              <Bubble
                key="typing"
                $role="assistant"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <TypingIndicator>
                  {[0, 1, 2].map((i) => (
                    <TypingDot key={i} custom={i} variants={dotVariants} animate="animate" />
                  ))}
                </TypingIndicator>
              </Bubble>
            )}
          </AnimatePresence>
          <div ref={bottomRef} />
        </MessageList>
      )}

      {messages.length === 0 && (
        <SuggestedQuestions>
          {SUGGESTED.map((q) => (
            <SuggestedPill key={q} onClick={() => handleSend(q)}>
              {q}
            </SuggestedPill>
          ))}
        </SuggestedQuestions>
      )}

      {error && <ErrorText>⚠ {error}</ErrorText>}

      <InputRow onSubmit={handleSubmit}>
        <ChatInput
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about this incident…"
          disabled={sending}
          autoComplete="off"
        />
        <SendButton
          type="submit"
          disabled={!input.trim() || sending}
          whileHover={{ scale: input.trim() && !sending ? 1.02 : 1 }}
          whileTap={{ scale: 0.98 }}
        >
          {sending ? '…' : 'Send'}
        </SendButton>
      </InputRow>
    </ChatWrapper>
  );
}
