import type { ComponentChildren } from 'preact';
import type { UIState } from '../state.ts';

interface PanelShellProps {
  title: string;
  ui: UIState;
  children: ComponentChildren;
}

export function PanelShell({ title, ui, children }: PanelShellProps) {
  return (
    <div class="panel">
      <div class="panel-header">
        <button
          class="panel-close"
          onClick={() => { ui.panel.value = 'none'; }}
          aria-label="Close panel"
        >
          ← Back
        </button>
        <h2 class="panel-title">{title}</h2>
      </div>
      <div class="panel-body">
        {children}
      </div>
    </div>
  );
}
