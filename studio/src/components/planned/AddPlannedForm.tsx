'use client';
/** Adds a planned video: its title and the day it should go out, for one channel. */
import {useRouter} from 'next/navigation';
import {useRef} from 'react';
import {Plus} from 'lucide-react';
import {useAction} from '@/hooks/useAction';
import {apiRequest} from '@/lib/api-client';

export function AddPlannedForm({channelId, defaultDay}: {channelId: string; defaultDay: string}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const {run, busy, error} = useAction();

  const submit = async (data: FormData) => {
    const ok = await run(() =>
      apiRequest('planned', {
        body: {channelId, title: data.get('title'), targetDate: data.get('targetDate')},
      }),
    );
    if (!ok) return;
    form.current?.reset();
    router.refresh();
  };

  return (
    <form ref={form} className="planned-form" action={submit}>
      <label className="field planned-form-title">
        <span className="field-label">Video title</span>
        <input
          className="input"
          name="title"
          required
          maxLength={120}
          placeholder="Title of the video"
        />
      </label>
      <label className="field">
        <span className="field-label">Goes out on</span>
        <input className="input" name="targetDate" type="date" required defaultValue={defaultDay} />
      </label>
      <button type="submit" className="btn btn-primary" disabled={busy}>
        <Plus size={15} aria-hidden="true" />
        {busy ? 'Adding…' : 'Add plan'}
      </button>
      {error && (
        <p className="form-error planned-form-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
