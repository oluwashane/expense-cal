import { useCallback, useEffect, useRef } from 'react';
import {
  useChatHistoryQuery,
  useExecuteOperatorActionsMutation,
  useOperatorCommandMutation,
} from '@/queries/analytics.queries';
import { useVoiceSpeaker } from '../hooks/use-voice-speaker';
import { AiExecutionTelemetry } from './AiExecutionTelemetry';
import { AiMessageBubble } from './AiMessageBubble';
import { CommandComposer, type CommandExecutionMode } from './CommandComposer';
import { CompanionHeader } from './CompanionHeader';
import { EmptyCompanionPrompts } from './EmptyCompanionPrompts';

interface AiCommandStreamProps {
  conversationId?: string;
  sidebarOpen: boolean;
  widgetCount: number;
  screenOpen: boolean;
  externalPrompt?: { id: number; text: string } | null;
  onToggleSidebar: () => void;
  onToggleScreen: () => void;
  onConversationCreated: (id: string) => void;
  onLiveActionsExecuted?: () => void;
}

export function AiCommandStream({
  conversationId,
  sidebarOpen,
  widgetCount,
  screenOpen,
  externalPrompt,
  onToggleSidebar,
  onToggleScreen,
  onConversationCreated,
  onLiveActionsExecuted,
}: AiCommandStreamProps) {
  const chatQuery = useChatHistoryQuery(conversationId);
  const commandMutation = useOperatorCommandMutation();
  const executeMutation = useExecuteOperatorActionsMutation();
  const { voiceReplyEnabled, speaking, speak, stopSpeaking, toggleVoiceReply } = useVoiceSpeaker();
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const lastExternalIdRef = useRef<number | null>(null);

  const sendPrompt = useCallback(
    async (promptText: string, executionMode: CommandExecutionMode) => {
      stopSpeaking();
      const res = await commandMutation.mutateAsync({
        prompt: promptText,
        executionMode,
        conversationId,
      });
      if (!conversationId && res.conversationId) {
        onConversationCreated(res.conversationId);
      }
      if (res.receipts.length > 0) {
        onLiveActionsExecuted?.();
      }
      speak(res.answer);
    },
    [
      commandMutation,
      conversationId,
      onConversationCreated,
      onLiveActionsExecuted,
      speak,
      stopSpeaking,
    ],
  );

  useEffect(() => {
    if (!externalPrompt || externalPrompt.id === lastExternalIdRef.current) return;
    lastExternalIdRef.current = externalPrompt.id;
    void sendPrompt(externalPrompt.text, 'AUTONOMOUS');
  }, [externalPrompt, sendPrompt]);

  const messages = chatQuery.data ?? [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, commandMutation.isPending]);

  return (
    <section className="flex-1 min-w-0 flex flex-col h-full bg-background">
      <CompanionHeader
        speaking={speaking}
        voiceReplyEnabled={voiceReplyEnabled}
        sidebarOpen={sidebarOpen}
        widgetCount={widgetCount}
        screenOpen={screenOpen}
        onToggleSidebar={onToggleSidebar}
        onToggleVoiceReply={toggleVoiceReply}
        onToggleScreen={onToggleScreen}
      />

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-3xl mx-auto w-full h-full">
          {chatQuery.isLoading ? (
            <div className="space-y-3">
              {[1, 2].map((s) => (
                <div key={s} className="h-16 bg-muted rounded-sm animate-pulse" />
              ))}
            </div>
          ) : messages.length === 0 ? (
            <EmptyCompanionPrompts
              onSelectPrompt={(sample) => void sendPrompt(sample, 'AUTONOMOUS')}
            />
          ) : (
            <div className="space-y-4 pb-2">
              {messages.map((msg) => (
                <AiMessageBubble
                  key={msg.id}
                  message={msg}
                  isExecuting={executeMutation.isPending}
                  onExecutePlan={(actions) => executeMutation.mutate(actions)}
                />
              ))}
              {commandMutation.isPending && <AiExecutionTelemetry />}
              <div ref={bottomRef} />
            </div>
          )}
        </div>
      </div>

      <CommandComposer
        isPending={commandMutation.isPending}
        errorMessage={commandMutation.error?.message}
        onSend={sendPrompt}
      />
    </section>
  );
}
