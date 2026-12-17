import { playCue } from '../lib/audio.ts';
import { useEffect, useRef, useState } from 'react';
import type { CatalogEntry } from '../../shared/types.ts';
import { iconUrl } from '../lib/manifest.ts';

export type MenuId = 'File' | 'Lessons' | 'Tools' | 'Sound' | 'Help';

export interface MenuEntry {
  key: string;
  icon: string;
  label: string;
  onSelect: () => void;
}

export interface MenuBarProps {
  scene: 'campus' | 'book' | 'cabinet' | 'lesson' | 'fair';
  inPracticeOrDiagram: boolean;
  muted: boolean;
  lessons: CatalogEntry[];
  onNavigateScene: (scene: 'campus' | 'book' | 'cabinet' | 'fair') => void;
  onOpenLesson: (lessonId: string) => void;
  onResetConfirm: () => void;
  onOpenCalculator: () => void;
  onHint: () => void;
  onZoom: () => void;
  onMixer: () => void;
  onReport: () => void;
  onToggleSound: () => void;
  onListen: () => void;
  onHelp: () => void;
  onAbout: () => void;
  onMenuOpenChange?: (open: boolean) => void;
}

const MENU_ORDER: MenuId[] = ['File', 'Lessons', 'Tools', 'Sound', 'Help'];

export function MenuBar({
  scene,
  inPracticeOrDiagram,
  muted,
  lessons,
  onNavigateScene,
  onOpenLesson,
  onResetConfirm,
  onOpenCalculator,
  onHint,
  onZoom,
  onMixer,
  onReport,
  onToggleSound,
  onListen,
  onHelp,
  onAbout,
  onMenuOpenChange,
}: MenuBarProps) {
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [dropdownLeft, setDropdownLeft] = useState(0);
  const barRef = useRef<HTMLElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const triggerRefs = useRef<Partial<Record<MenuId, HTMLButtonElement | null>>>({});

  useEffect(() => {
    onMenuOpenChange?.(openMenu !== null);
  }, [openMenu, onMenuOpenChange]);

  useEffect(() => {
    if (!openMenu) return;
    const handleDocClick = (event: MouseEvent) => {
      if (!barRef.current?.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        playCue('close');
        event.stopPropagation();
        const prev = openMenu;
        setOpenMenu(null);
        triggerRefs.current[prev]?.focus();
        return;
      }
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        const items = Array.from(
          dropdownRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? [],
        );
        if (items.length === 0) return;
        event.preventDefault();
        const idx = items.indexOf(document.activeElement as HTMLButtonElement);
        const delta = event.key === 'ArrowUp' ? -1 : 1;
        items[(idx + delta + items.length) % items.length].focus();
      }
    };
    document.addEventListener('mousedown', handleDocClick);
    document.addEventListener('keydown', handleKey, true);
    return () => {
      document.removeEventListener('mousedown', handleDocClick);
      document.removeEventListener('keydown', handleKey, true);
    };
  }, [openMenu]);

  useEffect(() => {
    if (!openMenu) return;
    const btn = triggerRefs.current[openMenu];
    const barEl = barRef.current;
    const ddEl = dropdownRef.current;
    if (btn && barEl && ddEl) {
      const clamped = Math.max(
        0,
        Math.min(btn.offsetLeft, barEl.clientWidth - ddEl.offsetWidth - 3),
      );
      setDropdownLeft(clamped);
    }
    ddEl?.querySelector<HTMLButtonElement>('button')?.focus();
  }, [openMenu]);

  const menuItems = (): Record<MenuId, MenuEntry[]> => {
    const lessonEntries: MenuEntry[] = [
      {
        key: 'all-lessons',
        icon: 'book',
        label: 'All lessons',
        onSelect: () => onNavigateScene('book'),
      },
      ...lessons
        .filter((l) => Boolean(l.menuLabel))
        .map((l) => ({
          key: `lesson-${l.lessonId}`,
          icon: l.icon,
          label: l.menuLabel as string,
          onSelect: () => onOpenLesson(l.lessonId),
        })),
    ];

    return {
      File: [
        { key: 'home', icon: 'home', label: 'Title screen', onSelect: () => onNavigateScene('campus') },
        { key: 'book', icon: 'book', label: 'Lesson book', onSelect: () => onNavigateScene('book') },
        { key: 'cabinet', icon: 'trophy', label: 'Trophy case', onSelect: () => onNavigateScene('cabinet') },
        { key: 'fair', icon: 'star', label: 'Puzzle Fair', onSelect: () => onNavigateScene('fair') },
        { key: 'reset', icon: 'retry', label: 'Reset progress', onSelect: onResetConfirm },
      ],
      Lessons: lessonEntries,
      Tools: [
        { key: 'fair', icon: 'star', label: 'Puzzle Fair', onSelect: () => onNavigateScene('fair') },
        { key:'report', icon:'student', label:'Report card', onSelect:onReport },
        { key: 'calc', icon: 'calculator', label: 'Calculator', onSelect: onOpenCalculator },
        ...(scene === 'lesson'
          ? [
              { key: 'hint', icon: 'hint', label: 'Show hint', onSelect: onHint },
              ...(inPracticeOrDiagram
                ? [{ key: 'zoom', icon: 'graph', label: 'Enlarge figure', onSelect: onZoom }]
                : []),
            ]
          : []),
        { key: 'cabinet', icon: 'trophy', label: 'Trophy case', onSelect: () => onNavigateScene('cabinet') },
      ],
      Sound: [
        { key:'mixer', icon:'sound', label:'Jukebox', onSelect:onMixer },
        {
          key: 'toggle',
          icon: muted ? 'muted' : 'sound',
          label: muted ? 'Unmute' : 'Mute all',
          onSelect: onToggleSound,
        },
        ...(scene === 'lesson'
          ? [{ key: 'listen', icon: 'book', label: 'Read aloud', onSelect: onListen }]
          : []),
      ],
      Help: [
        { key: 'help', icon: 'help', label: 'How to play', onSelect: onHelp },
        { key: 'about', icon: 'info', label: 'About Math Studio', onSelect: onAbout },
      ],
    };
  };

  const items = menuItems();

  return (
    <nav
      id="bar"
      ref={barRef}
      aria-label="Menu"
      onBlur={(e) => {
        if (e.relatedTarget && !barRef.current?.contains(e.relatedTarget as Node)) {
          setOpenMenu(null);
        }
      }}
    >
      {MENU_ORDER.map((menu) => (
        <button
          key={menu}
          ref={(el) => {
            triggerRefs.current[menu] = el;
          }}
          type="button"
          data-menu={menu}
          aria-expanded={openMenu === menu ? 'true' : 'false'}
          onClick={() => { playCue(openMenu===menu ? 'close':'menu'); setOpenMenu((prev) => (prev === menu ? null : menu)) }}
        >
          {menu}
        </button>
      ))}

      <div className="shortcuts">
        <button type="button" onClick={onReport} data-action="report-card"><img className="icon" src={iconUrl('student')} alt=""/>Report card</button>
        <button type="button" onClick={onMixer} data-action="jukebox"><img className="icon" src={iconUrl(muted?'muted':'sound')} alt=""/>Jukebox</button>
      </div>
      {openMenu ? (
        <div
          ref={dropdownRef}
          className="dropdown raised"
          style={{ left: `${dropdownLeft}px` }}
          role="menu"
          aria-label={`${openMenu} menu`}
        >
          {items[openMenu].map((entry) => (
            <button
              key={entry.key}
              type="button"
              role="menuitem"
              data-action={entry.key}
              onClick={() => {
                setOpenMenu(null);
                entry.onSelect();
              }}
            >
              <img className="icon" src={iconUrl(entry.icon)} alt="" />
              {entry.label}
            </button>
          ))}
        </div>
      ) : null}
    </nav>
  );
}
