'use client';
/**
 * Connect a channel: starts Google's device sign-in, shows the code to enter at Google's page, and
 * polls (at Google's interval) until the owner confirms, denies, or the code expires. Google is
 * asked for full YouTube access, so the channel can take uploads from the Library. On success the page refreshes with the new channel.
 */
import {useRouter} from 'next/navigation';
import {useCallback, useEffect, useRef, useState} from 'react';
import {Copy, ExternalLink, Plus, X} from 'lucide-react';
import {useAction} from '@/hooks/useAction';
import {apiRequest} from '@/lib/api-client';
import {errorMessage} from '@/lib/format';
import type {ConnectPoll, ConnectStart} from '@/types';
import {NewTabLink} from '@/components/ui/NewTabLink';

type Phase =
  | {step: 'idle'}
  | {step: 'code'; start: ConnectStart}
  | {step: 'done'; title: string}
  | {step: 'ended'; message: string};

export function ConnectChannelButton({label = 'Connect channel'}: {label?: string}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [phase, setPhase] = useState<Phase>({step: 'idle'});
  const {run, busy, error, setError} = useAction();

  const open = async () => {
    setPhase({step: 'idle'});
    dialog.current?.showModal();
    const start = await run(() => apiRequest<ConnectStart>('channels/connect', {body: {}}));
    if (start) setPhase({step: 'code', start});
  };
  const close = useCallback(() => {
    dialog.current?.close();
    setPhase({step: 'idle'});
    setError('');
  }, [setError]);

  // Poll while the code is shown; the server also refuses polls faster than Google allows.
  useEffect(() => {
    if (phase.step !== 'code') return;
    const {attemptId, interval} = phase.start;
    let timer: ReturnType<typeof setTimeout>;
    let active = true;
    const poll = async () => {
      try {
        const result = await apiRequest<ConnectPoll>('channels/connect/poll', {body: {attemptId}});
        if (!active) return;
        if (result.status === 'connected') {
          setPhase({step: 'done', title: result.title});
          router.refresh();
          return;
        }
        if (result.status === 'denied')
          return setPhase({step: 'ended', message: 'Access was denied at Google.'});
        if (result.status === 'expired')
          return setPhase({step: 'ended', message: 'The code expired. Start again.'});
      } catch (failure) {
        if (active) setPhase({step: 'ended', message: errorMessage(failure)});
        return;
      }
      timer = setTimeout(poll, interval * 1000);
    };
    timer = setTimeout(poll, interval * 1000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [phase, router]);

  return (
    <>
      <button type="button" className="btn btn-primary" onClick={() => void open()}>
        <Plus size={16} aria-hidden="true" />
        {label}
      </button>
      <dialog ref={dialog} className="dialog" aria-labelledby="connect-title" onClose={close}>
        <div className="dialog-head">
          <div>
            <h2 id="connect-title" className="panel-title">
              Connect a YouTube channel
            </h2>
            <p className="panel-description">
              Full access: Studio reads the channel and uploads the videos you send from the
              Library.
            </p>
          </div>
          <button type="button" className="icon-button" aria-label="Close" onClick={close}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="dialog-body stack">
          {phase.step === 'idle' && busy && (
            <p className="waiting">
              <span className="spinner" aria-hidden="true" />
              Asking Google for a code…
            </p>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {phase.step === 'code' && (
            <div className="stack">
              <p className="small">
                Open Google&apos;s page, sign in with the account that owns the channel, choose the
                channel, and enter this code:
              </p>
              <div className="device-code">
                <code>{phase.start.userCode}</code>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Copy code"
                  onClick={() => void navigator.clipboard.writeText(phase.start.userCode)}
                >
                  <Copy size={16} aria-hidden="true" />
                </button>
              </div>
              <NewTabLink
                className="btn btn-primary"
                href={phase.start.verificationUrl}
                icon={ExternalLink}
                iconSize={15}
              >
                Open Google
              </NewTabLink>
              <p className="waiting" role="status">
                <span className="spinner" aria-hidden="true" />
                Waiting for you to confirm at Google…
              </p>
            </div>
          )}
          {phase.step === 'done' && (
            <div className="stack">
              <p className="form-success" role="status">
                {phase.title} is connected.
              </p>
              <button type="button" className="btn btn-secondary" onClick={close}>
                Done
              </button>
            </div>
          )}
          {phase.step === 'ended' && (
            <div className="stack">
              <p className="form-error" role="alert">
                {phase.message}
              </p>
              <button type="button" className="btn btn-secondary" onClick={() => void open()}>
                Try again
              </button>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
