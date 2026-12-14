interface CustomCardItem {
  label: string;
  value: string;
  tone?: 'default' | 'accent' | 'success' | 'danger';
}

interface CustomCardWidgetProps {
  configJson?: Record<string, unknown>;
}

export function CustomCardWidget({ configJson }: CustomCardWidgetProps) {
  const summary = typeof configJson?.summary === 'string' ? configJson.summary : '';
  const rawItems = Array.isArray(configJson?.items) ? configJson.items : [];
  const items: CustomCardItem[] = rawItems
    .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === 'object'))
    .map((i): CustomCardItem => ({
      label: String(i.label ?? ''),
      value: String(i.value ?? ''),
      tone:
        i.tone === 'accent' || i.tone === 'success' || i.tone === 'danger'
          ? i.tone
          : 'default',
    }))
    .filter((i) => i.label || i.value);

  const toneClass = (tone?: CustomCardItem['tone']) => {
    switch (tone) {
      case 'accent':
        return 'text-accent';
      case 'success':
        return 'text-success';
      case 'danger':
        return 'text-destructive';
      default:
        return 'text-foreground';
    }
  };

  if (!summary && items.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Ask the companion to customize this card with your own metrics or action checklist.
      </p>
    );
  }

  return (
    <div className="space-y-3 text-xs">
      {summary && <p className="text-muted-foreground leading-relaxed">{summary}</p>}
      {items.length > 0 && (
        <div className="divide-y divide-border">
          {items.map((item, idx) => (
            <div key={`${item.label}-${idx}`} className="py-2 flex items-center justify-between gap-3">
              <span className="text-muted-foreground truncate">{item.label}</span>
              <span className={`font-mono tabular-nums font-medium shrink-0 ${toneClass(item.tone)}`}>
                {item.value}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
