'use client';
/**
 * Closes a menu or popover on a click outside it or the Escape key. `inside` decides whether a
 * clicked element belongs to it (so its own trigger buttons don't close it).
 */
import {useEffect} from 'react';

export function useDismiss(
  active: boolean,
  onDismiss: (reason: 'outside' | 'escape') => void,
  inside: (target: Element) => boolean,
) {
  useEffect(() => {
    if (!active) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (target && !inside(target)) onDismiss('outside');
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss('escape');
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [active, onDismiss, inside]);
}
