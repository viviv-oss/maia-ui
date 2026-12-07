// maia-ui capability tiers for React, new in maia-ui (not in merope; 7 Dec 2026), in the comfort row style of merope
// src/styles/prefs.css @ snapshot/flow-engine (df1621e): useCapability (the tier in force, what the device
// has, the saved choice and a setter) and CapabilityControl (the setting: Auto, Full, Lite, Basic, with the reason auto
// picked what it did). The logic is src/theme/capability.ts; docs/capability.md.

import { useEffect, useId, useSyncExternalStore } from 'react';
import {
  capability, capabilityOverride, FULL_FEATURES, installCapability, pickCapability, setCapabilityOverride, subscribeCapability,
  type CapabilityOverride, type CapabilityPick,
} from '../theme/capability';
import { Segmented } from './Controls';

// A prerendered page was drawn as full; hydration must match it, so the server snapshot is full and the real tier
// follows right after hydration (as useComfort does).
const SERVER_PICK = pickCapability(FULL_FEATURES);
const serverPick = () => SERVER_PICK;
const serverOverride = (): CapabilityOverride => 'auto';
const subscribe = (f: () => void) => subscribeCapability(f);

/** The tier in force (`pick.tier`, `pick.still`, `pick.features`), the saved choice and a setter. */
export function useCapability(): { pick: CapabilityPick; override: CapabilityOverride; set: (o: CapabilityOverride) => void } {
  useEffect(installCapability, []);
  const pick = useSyncExternalStore(subscribe, capability, serverPick);
  const override = useSyncExternalStore(subscribe, capabilityOverride, serverOverride);
  return { pick, override, set: setCapabilityOverride };
}

const OPTIONS: readonly { value: CapabilityOverride; label: string }[] = [
  { value: 'auto', label: 'Auto' }, { value: 'full', label: 'Full' }, { value: 'lite', label: 'Lite' }, { value: 'basic', label: 'Basic' },
];

/** Words for what auto picked, e.g. "Auto picked lite: no WebGL, 2 cores." */
export function capabilityWords(p: CapabilityPick): string {
  if (p.source === 'chosen') return `${cap(p.tier)} is chosen here. Auto would pick ${p.auto}${p.why.length ? ` (${p.why.join(', ')})` : ''}.`;
  return p.why.length ? `Auto picked ${p.tier}: ${p.why.join(', ')}.` : 'Auto picked full: this device runs everything.';
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export interface CapabilityControlProps {
  /** What lite and basic mean in this app, in a sentence. A plain default otherwise. */
  description?: string;
}

/** The setting row: Auto, Full, Lite or Basic, saved per machine. Fits a ComfortPanel's children or a settings page. */
export function CapabilityControl({ description }: CapabilityControlProps) {
  const { pick, override, set } = useCapability();
  const id = useId();
  return (
    <div className="comfort-row capability-row">
      <div className="comfort-copy">
        <span className="toggle-label" id={id}>Page weight</span>
        <span className="toggle-description">
          {description ?? 'Lite keeps everything working with still visuals; Basic is the plain page. For older or busy devices.'}{' '}
          {capabilityWords(pick)}
        </span>
      </div>
      <Segmented label="Page weight" value={override} options={OPTIONS} onChange={set} />
    </div>
  );
}
