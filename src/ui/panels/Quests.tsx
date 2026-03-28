import type { UIState } from '../state.ts';
import { PanelShell } from './PanelShell.tsx';

interface QuestsProps {
  ui: UIState;
}

export function Quests({ ui }: QuestsProps) {
  return (
    <PanelShell title="Quests & Knowledge" ui={ui}>
      <p class="panel-empty">
        No quests yet. The crew call you Stranger — perhaps that will change.
      </p>
    </PanelShell>
  );
}
