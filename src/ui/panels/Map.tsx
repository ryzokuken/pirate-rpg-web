import type { UIState } from '../state.ts';
import { PanelShell } from './PanelShell.tsx';

interface MapProps {
  ui: UIState;
}

export function Map({ ui }: MapProps) {
  return (
    <PanelShell title="World Map" ui={ui}>
      <p class="panel-empty">
        The map is blank. You remember nothing before the sea.
      </p>
      <p class="panel-empty">
        Explore, talk to strangers, and take risks to fill it in.
      </p>
    </PanelShell>
  );
}
