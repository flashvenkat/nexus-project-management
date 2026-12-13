import { CheckCircle2, Info, RotateCcw, Trash2, X } from 'lucide-react';
import { useNexusStore } from '@/store/useNexusStore';
import { cn } from '@/lib/utils';

export function ToastContainer() {
  const toasts = useNexusStore((s) => s.toasts);
  const dismissToast = useNexusStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
      role="region"
      aria-label="Notifications"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'animate-fade-in flex items-start gap-3 rounded-xl border bg-popover p-3.5 shadow-xl',
            toast.variant === 'destructive' ? 'border-destructive/40' : 'border-border'
          )}
        >
          <div className="mt-0.5 shrink-0">
            {toast.variant === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            ) : toast.variant === 'destructive' ? (
              <Trash2 className="h-4 w-4 text-rose-400" />
            ) : (
              <Info className="h-4 w-4 text-primary" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-foreground">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{toast.description}</p>
            )}
          </div>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                dismissToast(toast.id);
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-surface-elevated px-2 py-1 text-[11px] font-medium text-foreground hover:bg-surface-hover"
            >
              <RotateCcw className="h-3 w-3" />
              {toast.undoLabel ?? 'Undo'}
            </button>
          )}
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
