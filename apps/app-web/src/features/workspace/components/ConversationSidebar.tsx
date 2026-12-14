import { MessageSquare, Plus, Trash2 } from 'lucide-react';
import {
  useConversationsQuery,
  useDeleteConversationMutation,
} from '@/queries/analytics.queries';

interface ConversationSidebarProps {
  activeConversationId?: string;
  onSelectConversation: (id?: string) => void;
}

export function ConversationSidebar({
  activeConversationId,
  onSelectConversation,
}: ConversationSidebarProps) {
  const conversationsQuery = useConversationsQuery();
  const deleteMutation = useDeleteConversationMutation();

  const conversations = conversationsQuery.data ?? [];

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    deleteMutation.mutate(id, {
      onSuccess: () => {
        if (activeConversationId === id) {
          onSelectConversation(undefined);
        }
      },
    });
  };

  return (
    <aside className="w-64 shrink-0 bg-secondary/50 border-r border-border flex flex-col h-full">
      <div className="p-3 border-b border-border">
        <button
          type="button"
          onClick={() => onSelectConversation(undefined)}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-primary text-primary-foreground rounded-sm hover:opacity-90 transition"
        >
          <Plus className="w-3.5 h-3.5" />
          New Chat
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {conversationsQuery.isLoading ? (
          <div className="space-y-1.5 p-1">
            {[1, 2, 3].map((s) => (
              <div key={s} className="h-8 bg-muted rounded-sm animate-pulse" />
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <p className="text-xs text-muted-foreground px-3 py-6 text-center">
            No conversations yet.
          </p>
        ) : (
          conversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            return (
              <div
                key={conv.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectConversation(conv.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelectConversation(conv.id);
                }}
                className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-sm text-xs cursor-pointer transition ${
                  isActive
                    ? 'bg-card border border-border text-foreground font-medium'
                    : 'text-muted-foreground hover:bg-card/70 hover:text-foreground border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-60" />
                  <span className="truncate">{conv.title}</span>
                </div>
                <button
                  type="button"
                  disabled={deleteMutation.isPending}
                  onClick={(e) => handleDelete(e, conv.id)}
                  className="p-1 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition shrink-0"
                  title="Delete conversation"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
