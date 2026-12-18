// maia-ui icons. Source: merope src/ui/Icons.tsx @ snapshot/flow-engine (df1621e). Added here: Stop, Copy, Check, Shuffle, Plus, Volume,
// Star (outline; pass filled for a favourite), Undo and Redo, Heart (outline or filled), Tuck (fold a panel away) and Mixer (three faders).

import type { SVGProps } from 'react';

export type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 16, ...props }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    ...props,
  };
}

export function PlayIcon(props: IconProps) {
  return (
    <svg {...base(props)} fill="currentColor" stroke="none">
      <path d="M8 5.6v12.8a.7.7 0 0 0 1.06.6l10.2-6.4a.7.7 0 0 0 0-1.2L9.06 5A.7.7 0 0 0 8 5.6Z" />
    </svg>
  );
}

export function PauseIcon(props: IconProps) {
  return (
    <svg {...base(props)} fill="currentColor" stroke="none">
      <rect x="7" y="5.5" width="3.4" height="13" rx="1.1" />
      <rect x="13.6" y="5.5" width="3.4" height="13" rx="1.1" />
    </svg>
  );
}

export function PreviousIcon(props: IconProps) {
  return (
    <svg {...base(props)} fill="currentColor" stroke="none">
      <rect x="5" y="6" width="2.2" height="12" rx="1" />
      <path d="M19 6.7v10.6a.7.7 0 0 1-1.07.6l-8.2-5.3a.7.7 0 0 1 0-1.2l8.2-5.3A.7.7 0 0 1 19 6.7Z" />
    </svg>
  );
}

export function NextIcon(props: IconProps) {
  return (
    <svg {...base(props)} fill="currentColor" stroke="none">
      <rect x="16.8" y="6" width="2.2" height="12" rx="1" />
      <path d="M5 6.7v10.6a.7.7 0 0 0 1.07.6l8.2-5.3a.7.7 0 0 0 0-1.2l-8.2-5.3A.7.7 0 0 0 5 6.7Z" />
    </svg>
  );
}

export function ChevronUpIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m6 14 6-6 6 6" />
    </svg>
  );
}

/** Down: fold something away (a panel collapses), or open a list below. */
export function ChevronDownIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m6 10 6 6 6-6" />
    </svg>
  );
}

/** Left and right: the previous and next item in a list (a preset, a page). */
export function ChevronLeftIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m14 6-6 6 6 6" />
    </svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m10 6 6 6-6 6" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

/** A power symbol: a gap-topped ring with a bar. A bypass or on/off switch. */
export function PowerIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3.5v8" />
      <path d="M7 6.3a7.5 7.5 0 1 0 10 0" />
    </svg>
  );
}

export function GearIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="3.1" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.9 19.3a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.54 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.7 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.54h.08A1.7 1.7 0 0 0 10.1 3V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.46 9v.08A1.7 1.7 0 0 0 21 10.1h.09a2 2 0 1 1 0 4H21a1.7 1.7 0 0 0-1.6 1Z" />
    </svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </svg>
  );
}

export function ArrowUpRightIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M7 17 17 7M9 7h8v8" />
    </svg>
  );
}

// New in maia-ui, same 24px grid, 1.7 stroke, round caps.

export function StopIcon(props: IconProps) {
  return (
    <svg {...base(props)} fill="currentColor" stroke="none">
      <rect x="6.5" y="6.5" width="11" height="11" rx="2.2" />
    </svg>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2.6" />
      <path d="M15.5 5.5h-8a2 2 0 0 0-2 2v8" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m5.5 12.5 4.2 4.2 8.8-9.4" />
    </svg>
  );
}

/** A pair of beamed notes: music, a station, sound to play. */
export function MusicIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9 18V6l10-2v12" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="16" r="2.5" />
    </svg>
  );
}

/** Two frames, one behind the other: pictures, looks, presets to go through. */
export function FramesIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="8" width="13" height="11" rx="2" />
      <path d="M8 5h11a2 2 0 0 1 2 2v9" />
      <path d="m6 16 3-3 2.5 2.5L13 14l3 3" />
    </svg>
  );
}

/** Share: a box with an arrow leaving it (send this to someone). */
export function ShareIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3v12" />
      <path d="M7.5 7.5 12 3l4.5 4.5" />
      <path d="M8 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-2" />
    </svg>
  );
}

/** Keys: a little keyboard, two black keys over three white (jam keys, a piano). */
export function KeysIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M9 12.5V19M15 12.5V19" />
      <path d="M7.5 5v7.5h3V5M13.5 5v7.5h3V5" />
    </svg>
  );
}

export function ShuffleIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7h3.2c2.2 0 3.4 1 4.6 3l.4.7c1.2 2 2.4 3.3 4.6 3.3H20M4 17h3.2c1.3 0 2.3-.4 3.1-1.2M14 8.2c.8-.8 1.8-1.2 3-1.2h3" />
      <path d="m17.5 4.5 2.5 2.5-2.5 2.5M17.5 14.5l2.5 2.5-2.5 2.5" />
    </svg>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 6v12M6 12h12" />
    </svg>
  );
}

export function VolumeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 10v4h3l4 3.5v-11L8 10H5Z" />
      <path d="M15.5 9.5a3.5 3.5 0 0 1 0 5M17.8 7.2a6.6 6.6 0 0 1 0 9.6" />
    </svg>
  );
}

/** A five-point star. `filled` draws it solid (a favourite that is on). */
export function StarIcon({ filled = false, ...props }: IconProps & { filled?: boolean }) {
  return (
    <svg {...base(props)} fill={filled ? 'currentColor' : 'none'}>
      <path d="m12 4.2 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4-3.9-3.8 5.4-.8L12 4.2Z" />
    </svg>
  );
}

/** A QR code (three corner squares and a few modules): "show the code for a phone". */
export function QrIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4.5" y="4.5" width="5.5" height="5.5" rx="1" />
      <rect x="14" y="4.5" width="5.5" height="5.5" rx="1" />
      <rect x="4.5" y="14" width="5.5" height="5.5" rx="1" />
      <path d="M14 14h2.5v2.5M19.5 14v.01M14 19.5h.01M17 19.5h2.5V17" />
    </svg>
  );
}

/** A slow wave in a circle: "comfort" (reduce motion, calm visuals). New in maia-ui. */
export function ComfortIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M7.2 12.6c1.6-1.5 3.2-1.5 4.8 0s3.2 1.5 4.8 0" />
    </svg>
  );
}

/** A lightning bolt: Performance mode (less visual noise). New in maia-ui. */
export function BoltIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M13.2 3.8 6.2 13.4h5.2l-1 6.8 7.4-9.8h-5.3l.7-6.6Z" />
    </svg>
  );
}

/** Motion, three steps (how much a page's pictures move): full is a wave with motion lines, gentle one slow wave,
 *  still a level line. Pairs with Comfort's choices; new in maia-ui. */
export function MotionFullIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 12c2-4.2 4-4.2 6 0s4 4.2 6 0 3-4.2 5 0" />
      <path d="M4.5 6.5h3M16.5 17.5h3" />
    </svg>
  );
}

export function MotionGentleIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 12c2.8-2.6 5.7-2.6 8.5 0s5.7 2.6 8.5 0" />
    </svg>
  );
}

export function MotionStillIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 12h16" />
      <circle cx="12" cy="12" r="1.4" />
    </svg>
  );
}

/** A flask: experimental pieces (the Experimental switch). New in maia-ui. */
export function FlaskIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9.5 3.5h5M10.4 3.5v5.6L5.3 18a1.6 1.6 0 0 0 1.4 2.5h10.6a1.6 1.6 0 0 0 1.4-2.5l-5.1-8.9V3.5" />
      <path d="M7.6 14.5h8.8" />
    </svg>
  );
}

// Pop chrome (design pass pop-chrome, A): the DockPanel header's move and size marks. Drafted by qwen3:8b (Ollama), reviewed.
/** Move a panel to its next dock side: a window with its docked edge marked. */
export function DockSideIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M14.5 4.5v15" />
      <path d="M17.5 9.5v5" strokeWidth={2.4} />
    </svg>
  );
}

/** Expand to full: two corners pulled outward. */
export function ExpandIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M14 4h6v6M20 4l-6.5 6.5M10 20H4v-6M4 20l6.5-6.5" />
    </svg>
  );
}

/** Restore size: two corners pushed back in. */
export function RestoreIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20 10h-6V4M14 10l6.5-6.5M4 14h6v6M10 14l-6.5 6.5" />
    </svg>
  );
}

/** A closed padlock: something is held as it is. */
export function LockIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6.5 11h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11" />
    </svg>
  );
}

/** The same padlock, open. */
export function UnlockIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6.5 11h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM8.5 11V7.5a3.5 3.5 0 0 1 6.8-1.2" />
    </svg>
  );
}

/** Undo: an arrow curling back to the left (14 Dec 2026). */
export function UndoIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9 14 4.5 9.5 9 5" />
      <path d="M4.5 9.5h9.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  );
}

/** Redo: Undo's mirror, curling on to the right (14 Dec 2026). */
export function RedoIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m15 14 4.5-4.5L15 5" />
      <path d="M19.5 9.5H10a5.5 5.5 0 0 0 0 11h3" />
    </svg>
  );
}

/** A small solid cup with steam, to sit beside a word the way a heart does. */
export function CoffeeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 10h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill="currentColor" />
      <path d="M17 11.5h1.2a2.4 2.4 0 0 1 0 4.8H17M8 6.5c-.9-1.2.9-1.8 0-3M13 6.5c-.9-1.2.9-1.8 0-3" strokeWidth={2} />
    </svg>
  );
}

/** Three bars: opens a page's menu (a slim mobile header). */
export function MenuIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7h16M4 12h16M4 17h16" strokeWidth={2} />
    </svg>
  );
}

/** An envelope: email, or copy an address. */
export function MailIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" strokeWidth={2} />
      <path d="m4 7.5 8 6 8-6" strokeWidth={2} />
    </svg>
  );
}

/** A page with lines: a document, a résumé. */
export function DocumentIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M7 3h7l4 4v14H7z" strokeWidth={2} strokeLinejoin="round" />
      <path d="M14 3v4h4M10 12h5M10 16h5" strokeWidth={2} />
    </svg>
  );
}

/** GitHub's mark, for links to a GitHub profile or repo. From Simple Icons (simpleicons.org, CC0 1.0), unaltered;
 *  the GitHub logo is GitHub's trademark, used here only to name the link. Filled in the current colour. */
export function GitHubMarkIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false" {...props}>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

/** A radio: a set with a dial and a speaker grille, the endless stations (16 Dec 2026, ozo fm's radio and player switch). */
export function RadioIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m7 7.5 9.5-4" />
      <rect x="3.5" y="7.5" width="17" height="12" rx="2.4" />
      <circle cx="15.5" cy="13.5" r="2.6" />
      <path d="M7 11.5h3.5M7 14.5h3.5M7 17.5h3.5" />
    </svg>
  );
}

/** A queue: three lines of songs with a note on the last, what plays next (16 Dec 2026, ozo fm's player). */
export function QueueIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 6h15M4 11h15M4 16h8" />
      <path d="M17 20.5V14l3.5-1" />
      <circle cx="15.3" cy="20.5" r="1.7" />
    </svg>
  );
}

/** A mixer: three faders at different heights, "open the channel mixer" (17 Dec 2026, ozo fm's player). */
export function MixerIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 4v16M12 4v16M18 4v16" />
      <path d="M4 14h4M10 8h4M16 16h4" />
    </svg>
  );
}

/** A heart: "keep this" or "a favourite". Outline; pass filled when it is kept. */
export function HeartIcon({ filled = false, ...props }: IconProps & { filled?: boolean }) {
  return (
    <svg {...base(props)} fill={filled ? 'currentColor' : 'none'}>
      <path d="M12 19.6s-7.2-4.4-7.2-9.5A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.2 2.5c0 5.1-7.2 9.5-7.2 9.5Z" />
    </svg>
  );
}

/** A chevron dropping onto a bar: "tuck this panel away" (fold it to the edge), not "open a list" (ChevronDownIcon). */
export function TuckIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M7 8.5l5 5 5-5" />
      <path d="M5 18.5h14" />
    </svg>
  );
}

// Project parts and actions (18 Dec 2026): same 24 px grid, 1.7 stroke, round caps. Search stays SearchIcon.

/** An open-top bin: a storage box with a lip. */
export function BinIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 8.5h14v10.2a1.8 1.8 0 0 1-1.8 1.8H6.8A1.8 1.8 0 0 1 5 18.7V8.5Z" />
      <path d="M5 8.5 7.2 5h9.6L19 8.5" />
    </svg>
  );
}

/** A flat plate: a thin slab with a centre line. */
export function PlateIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="8.5" width="17" height="7" rx="1.6" />
      <path d="M7 12h10" />
    </svg>
  );
}

/** A drawer: a cabinet face with two pulls. */
export function DrawerIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4" y="4.5" width="16" height="15" rx="2" />
      <path d="M4 12h16" />
      <path d="M10 8.2h4M10 15.8h4" />
    </svg>
  );
}

/** A wall plate: a tall panel with a grid of holes. */
export function WallIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="6" y="3.5" width="12" height="17" rx="1.8" />
      <path d="M10 8h.01M14 8h.01M10 12h.01M14 12h.01M10 16h.01M14 16h.01" />
    </svg>
  );
}

/** A cutout: a plate with a hole through it. */
export function CutoutIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4" y="4" width="16" height="16" rx="2.2" />
      <circle cx="12" cy="12" r="3.4" />
    </svg>
  );
}

/** A cable: a lead with two ends and a slack curve. */
export function CableIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 8h3.2" />
      <path d="M16.3 16H19.5" />
      <path d="M7.7 8c0 5.2 2.2 8 8.6 8" />
    </svg>
  );
}

/** A connector: a plug body with two pins. */
export function ConnectorIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="8" y="9" width="8" height="8.5" rx="1.6" />
      <path d="M10.2 9V5.2M13.8 9V5.2" />
      <path d="M12 17.5V20" />
    </svg>
  );
}

/** Storage: three stacked boxes, largest at the bottom. */
export function StorageIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4.5" y="14.2" width="15" height="5.3" rx="1.3" />
      <rect x="6" y="9.2" width="12" height="5" rx="1.3" />
      <rect x="7.5" y="4.5" width="9" height="4.7" rx="1.3" />
    </svg>
  );
}

/** Filament: a spool seen face-on, with a loose end. */
export function FilamentIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12.4" r="7.2" />
      <circle cx="12" cy="12.4" r="2.5" />
      <path d="M12 5.2c3.4.2 6.2 1.6 7.4 3.4" />
    </svg>
  );
}

/** Materials: three stacked sheets, offset like layers on hand. */
export function MaterialsIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 16.5 12 19.5l7.5-3" />
      <path d="M4.5 12.2 12 15.2l7.5-3" />
      <path d="M4.5 8 12 11l7.5-3L12 5 4.5 8Z" />
    </svg>
  );
}

/** A wedge: a ramp with a hook at the high end. */
export function WedgeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 18.5h15L16 6.5 4.5 18.5Z" />
      <path d="M16 6.5V4h3.2" />
    </svg>
  );
}

/** A clamp: a C-jaw with a screw. */
export function ClampIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8 5.5h8.5M8 5.5v13M8 18.5h8.5" />
      <path d="M16.5 8.2v7.6" />
      <path d="M14.2 12h4.6" />
    </svg>
  );
}

/** Autofill: a grid of holes with a plus, filling the empty ones. */
export function AutofillIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="7" cy="8" r="1.35" />
      <circle cx="12" cy="8" r="1.35" />
      <circle cx="7" cy="13" r="1.35" />
      <circle cx="12" cy="13" r="1.35" />
      <circle cx="7" cy="18" r="1.35" />
      <circle cx="12" cy="18" r="1.35" />
      <path d="M17.2 6.2v5.2M14.6 8.8h5.2" />
    </svg>
  );
}

/** A manifest: a list of lanes on a sheet. */
export function ManifestIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="5.5" y="3.5" width="13" height="17" rx="1.8" />
      <path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4.5" />
    </svg>
  );
}

/** Save: a disk with a shutter and a label window. */
export function SaveIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 4.5h9.2L19.5 8.8V19a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V6A1.5 1.5 0 0 1 6 4.5Z" />
      <path d="M8 4.5v5h7.2" />
      <rect x="8" y="13" width="8" height="5.2" rx="1" />
    </svg>
  );
}

/** Frame: four corner marks, "fit this view". Distinct from FramesIcon (pictures) and ExpandIcon (grow). */
export function FrameIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 8.5V5.5A1 1 0 0 1 5.5 4.5H8.5" />
      <path d="M15.5 4.5h3a1 1 0 0 1 1 1v3" />
      <path d="M19.5 15.5v3a1 1 0 0 1-1 1h-3" />
      <path d="M8.5 19.5h-3a1 1 0 0 1-1-1v-3" />
    </svg>
  );
}
