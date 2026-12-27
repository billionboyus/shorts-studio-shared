'use client';
/**
 * Choosing one channel, shown with its YouTube picture: a select-styled button that opens a list
 * of the channels (a native <select> can't show pictures). Works from the keyboard (arrows,
 * Home/End, Enter or Space to choose, Escape to close) and closes on a click outside. With
 * `emptyLabel`, the list starts with a "no channel" choice (value '').
 */
import {useCallback, useId, useRef, useState} from 'react';
import {Check} from 'lucide-react';
import {useDismiss} from '@/hooks/useDismiss';
import {ChannelAvatar} from './ChannelAvatar';

export type PickerChannel = {id: string; name: string; picture: string};

type Choice = {id: string; channel: PickerChannel | null};

export function ChannelPicker({
  channels,
  value,
  onChange,
  label,
  emptyLabel,
  small,
}: {
  channels: PickerChannel[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  emptyLabel?: string;
  small?: boolean;
}) {
  const ids = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const choices: Choice[] = [
    ...(emptyLabel !== undefined ? [{id: '', channel: null}] : []),
    ...channels.map(channel => ({id: channel.id, channel})),
  ];
  const selectedIndex = choices.findIndex(choice => choice.id === value);
  const selected = choices[selectedIndex];
  const close = useCallback(() => setOpen(false), []);
  const inside = useCallback((target: Element) => !!root.current?.contains(target), []);
  useDismiss(open, close, inside);

  const show = () => {
    setActive(Math.max(0, selectedIndex));
    setOpen(true);
  };
  const choose = (id: string) => {
    onChange(id);
    setOpen(false);
    button.current?.focus();
  };
  // The list keeps focus on the button (aria-activedescendant), so one handler drives it all.
  const onKeyDown = (event: React.KeyboardEvent) => {
    const last = choices.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(active + 1, last),
      ArrowUp: Math.max(active - 1, 0),
      Home: 0,
      End: last,
    };
    if (event.key in moves) {
      event.preventDefault();
      if (open) setActive(moves[event.key]);
      else show();
    } else if ((event.key === 'Enter' || event.key === ' ') && open) {
      event.preventDefault();
      if (choices[active]) choose(choices[active].id);
    }
  };
  const face = (choice: Choice | undefined) =>
    choice?.channel ? (
      <>
        <ChannelAvatar name={choice.channel.name} picture={choice.channel.picture} size={24} />
        <span className="truncate">{choice.channel.name}</span>
      </>
    ) : (
      <span className="muted truncate">{emptyLabel ?? 'No channel'}</span>
    );

  return (
    <div className={`picker${small ? ' picker-sm' : ''}`} ref={root}>
      <button
        ref={button}
        type="button"
        className="select picker-button"
        role="combobox"
        aria-label={label}
        aria-controls={`${ids}-list`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-activedescendant={open ? `${ids}-${active}` : undefined}
        disabled={!choices.length}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
      >
        {face(selected)}
      </button>
      {open && (
        <div
          id={`${ids}-list`}
          className="dropdown-menu picker-list"
          role="listbox"
          aria-label={label}
        >
          {choices.map((choice, index) => (
            <div
              key={choice.id || 'none'}
              id={`${ids}-${index}`}
              role="option"
              aria-selected={choice.id === value}
              className={`menu-item picker-option${index === active ? ' picker-option-active' : ''}`}
              onPointerEnter={() => setActive(index)}
              onClick={() => choose(choice.id)}
            >
              {face(choice)}
              {choice.id === value && (
                <Check className="picker-check" size={15} aria-hidden="true" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
