import { useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useWorkspaceWidgetsQuery } from '@/queries/workspace.queries';
import { AdaptiveCanvas } from './AdaptiveCanvas';
import { AiCommandStream } from './AiCommandStream';
import { CommandPaletteModal } from './CommandPaletteModal';
import { ConversationSidebar } from './ConversationSidebar';

interface AiWorkspaceContainerProps {
  conversationId?: string;
}

export function AiWorkspaceContainer({ conversationId }: AiWorkspaceContainerProps) {
  const navigate = useNavigate();
  const widgetsQuery = useWorkspaceWidgetsQuery();
  const widgets = widgetsQuery.data ?? [];
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [screenOpen, setScreenOpen] = useState(false);
  const [screenExpanded, setScreenExpanded] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [externalPrompt, setExternalPrompt] = useState<{ id: number; text: string } | null>(null);
  const prevWidgetCount = useRef<number | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    const onOpenPalette = () => setPaletteOpen(true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('expensecal:open-palette', onOpenPalette);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('expensecal:open-palette', onOpenPalette);
    };
  }, []);

  useEffect(() => {
    if (widgetsQuery.isLoading) return;
    if (prevWidgetCount.current !== null && widgets.length > prevWidgetCount.current) {
      setScreenOpen(true);
    }
    if (widgets.length === 0) {
      setScreenOpen(false);
      setScreenExpanded(false);
    }
    prevWidgetCount.current = widgets.length;
  }, [widgets.length, widgetsQuery.isLoading]);

  const handleSelectConversation = useCallback(
    (id?: string) => {
      void navigate({
        to: '/dashboard',
        search: { c: id },
        replace: true,
      });
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setSidebarOpen(false);
      }
    },
    [navigate],
  );

  const handleQuickPrompt = useCallback((text: string) => {
    setScreenExpanded(false);
    setExternalPrompt({ id: Date.now(), text });
  }, []);

  return (
    <div className="relative flex-1 min-h-0 flex w-full overflow-hidden">
      {sidebarOpen && (
        <>
          <div
            className="fixed inset-0 z-20 bg-foreground/20 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="fixed inset-y-12 left-0 z-30 flex lg:static lg:inset-auto lg:z-auto">
            <ConversationSidebar
              activeConversationId={conversationId}
              onSelectConversation={handleSelectConversation}
            />
          </div>
        </>
      )}

      {!screenExpanded && (
        <AiCommandStream
          conversationId={conversationId}
          sidebarOpen={sidebarOpen}
          widgetCount={widgets.length}
          screenOpen={screenOpen}
          externalPrompt={externalPrompt}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          onToggleScreen={() => setScreenOpen((v) => !v)}
          onConversationCreated={handleSelectConversation}
          onLiveActionsExecuted={() => setScreenOpen(true)}
        />
      )}

      {widgets.length > 0 && screenOpen && (
        <div
          className={
            screenExpanded
              ? 'flex-1 min-w-0 flex h-full'
              : 'fixed inset-y-12 right-0 z-30 w-full max-w-[480px] flex lg:static lg:inset-auto lg:z-auto lg:w-auto'
          }
        >
          <AdaptiveCanvas
            widgets={widgets}
            expanded={screenExpanded}
            onToggleExpand={() => setScreenExpanded((v) => !v)}
            onClose={() => {
              setScreenOpen(false);
              setScreenExpanded(false);
            }}
            onQuickPrompt={handleQuickPrompt}
          />
        </div>
      )}
      <CommandPaletteModal
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onRunPrompt={handleQuickPrompt}
        onNewChat={() => handleSelectConversation(undefined)}
        onToggleScreen={() => setScreenOpen((v) => !v)}
      />
    </div>
  );
}
