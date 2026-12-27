'use client';
/**
 * A "…" button that opens a small menu of actions under it. Closes on a choice, a click outside,
 * Escape, or a scroll or resize. Items can be marked dangerous (red) and start a new group with a
 * divider.
 *
 * The menu floats (position: fixed) so a scrolling table can't cut it off, and opens above the
 * button when there isn't room below. Its place is set through the element's style object (CSSOM),
 * which the Content-Security-Policy allows, unlike a style attribute in the HTML.
 */
import {useCallback, useLayoutEffect, useRef, useState} from 'react';
import {Ellipsis, type LucideIcon} from 'lucide-react';
import {useDismiss} from '@/hooks/useDismiss';

export type MenuAction = {
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
  danger?: boolean;
  /** Draw a divider above this item. */
  divider?: boolean;
};

/** The gap between the button and the menu, and the menu and the window's edge. */
const gap = 4;
const margin = 8;

export function DropdownMenu({label, items}: {label: string; items: MenuAction[]}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const inside = useCallback((target: Element) => !!root.current?.contains(target), []);
  useDismiss(open, close, inside);

  // Place the menu before it paints: below the button, or above it when below is too short and
  // above has more room; right-aligned with the button and kept inside the window.
  useLayoutEffect(() => {
    const list = menu.current;
    const button = root.current?.firstElementChild;
    if (!open || !list || !button) return;
    const anchor = button.getBoundingClientRect();
    const {offsetWidth: width, offsetHeight: height} = list;
    const below = window.innerHeight - anchor.bottom - margin;
    const above = anchor.top - margin;
    const up = height + gap > below && above > below;
    const top = up ? anchor.top - gap - height : anchor.bottom + gap;
    const left = Math.min(
      Math.max(margin, anchor.right - width),
      window.innerWidth - width - margin,
    );
    list.style.top = `${Math.max(margin, top)}px`;
    list.style.left = `${left}px`;
    list.classList.toggle('dropdown-menu-up', up);
  }, [open]);

  // A fixed menu would drift away from its button on scroll, so it closes instead.
  useLayoutEffect(() => {
    if (!open) return;
    const onMove = (event: Event) => {
      if (event.target instanceof Node && menu.current?.contains(event.target)) return;
      setOpen(false);
    };
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    return () => {
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
    };
  }, [open]);

  return (
    <div className="dropdown" ref={root}>
      <button
        type="button"
        className="btn btn-secondary btn-icon"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Ellipsis size={16} aria-hidden="true" />
      </button>
      {open && (
        <div ref={menu} className="dropdown-menu dropdown-menu-floating" role="menu">
          {items.map(({label: text, icon: Icon, onSelect, danger, divider}) => (
            <button
              key={text}
              type="button"
              role="menuitem"
              className={`menu-item${danger ? ' menu-item-danger' : ''}${divider ? ' menu-item-divider' : ''}`}
              onClick={() => {
                setOpen(false);
                onSelect();
              }}
            >
              {Icon && <Icon size={14} aria-hidden="true" />}
              {text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
