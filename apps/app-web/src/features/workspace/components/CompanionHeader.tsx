import { LayoutGrid, PanelLeft, Volume2, VolumeX } from 'lucide-react';

interface CompanionHeaderProps {
  speaking: boolean;
  voiceReplyEnabled: boolean;
  sidebarOpen: boolean;
  widgetCount: number;
  screenOpen: boolean;
  onToggleSidebar: () => void;
  onToggleVoiceReply: () => void;
  onToggleScreen: () => void;
}

export function CompanionHeader({
  speaking,
  voiceReplyEnabled,
  sidebarOpen,
  widgetCount,
  screenOpen,
  onToggleSidebar,
  onToggleVoiceReply,
  onToggleScreen,
}: CompanionHeaderProps) {
  return (
    <div className="h-12 shrink-0 px-4 border-b border-border bg-card flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className={`p-1.5 rounded-sm border transition ${
            sidebarOpen
              ? 'bg-secondary border-border text-foreground'
              : 'bg-card border-transparent text-muted-foreground hover:bg-secondary hover:text-foreground'
          }`}
          title={sidebarOpen ? 'Hide chat history' : 'Show chat history'}
        >
          <PanelLeft className="w-4 h-4" />
        </button>
        <span className="text-sm font-semibold text-foreground truncate">
          {speaking ? 'Speaking aloud...' : 'Financial Companion'}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleVoiceReply}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-secondary border border-border rounded-sm text-foreground hover:bg-muted transition"
          title={voiceReplyEnabled ? 'Mute spoken replies' : 'Enable spoken replies'}
        >
          {voiceReplyEnabled ? (
            <Volume2 className="w-3.5 h-3.5 text-accent" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 text-muted-foreground" />
          )}
          <span className="hidden sm:inline">{voiceReplyEnabled ? 'Voice On' : 'Muted'}</span>
        </button>

        {widgetCount > 0 && (
          <button
            type="button"
            onClick={onToggleScreen}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border rounded-sm transition ${
              screenOpen
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card border-border text-foreground hover:bg-secondary'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>My Screen ({widgetCount})</span>
          </button>
        )}
      </div>
    </div>
  );
}
