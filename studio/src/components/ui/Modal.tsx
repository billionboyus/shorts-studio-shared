'use client';
/**
 * The one pop-up window: a modal <dialog> with a title, an optional line under it, a close button,
 * a body and an optional footer. A `bare` window (the player) has no title bar: only a close button
 * over its body, which then names itself through `title` for screen readers. Open while `open` is true; Escape, the close button and a click on
 * the backdrop all call `onClose`.
 */
import {useEffect, useRef, type ReactNode} from 'react';
import {X} from 'lucide-react';

export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  footer,
  bare = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  size?: 'md' | 'lg' | 'wide' | 'player';
  footer?: ReactNode;
  bare?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={`modal modal-${size}${bare ? ' modal-bare' : ''}`}
      aria-label={bare && typeof title === 'string' ? title : undefined}
      onClose={onClose}
      onClick={event => {
        // A click on the dialog element itself (not its content) is a click on the backdrop.
        if (event.target === ref.current) onClose();
      }}
    >
      {open && bare && (
        <>
          <button
            type="button"
            className="icon-button modal-close-float"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={16} aria-hidden="true" />
          </button>
          <div className="modal-body">{children}</div>
        </>
      )}
      {open && !bare && (
        <>
          <div className="modal-head">
            <div className="modal-heading">
              <h2 className="modal-title">{title}</h2>
              {description && <p className="modal-description">{description}</p>}
            </div>
            <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <div className="modal-body">{children}</div>
          {footer && <div className="modal-footer">{footer}</div>}
        </>
      )}
    </dialog>
  );
}
