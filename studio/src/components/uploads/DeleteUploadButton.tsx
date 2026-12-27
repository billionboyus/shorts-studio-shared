'use client';
/**
 * The Uploads page's delete button for a scheduled video Studio uploaded: asks first (the Library's
 * "Delete from YouTube" window), then refreshes the page. `id` is the Library video's id.
 */
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Trash2} from 'lucide-react';
import {UnuploadWindow} from '@/components/library/LibraryDialogs';

export function DeleteUploadButton({id, title}: {id: string; title: string}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="btn btn-danger-soft btn-icon"
        aria-label={`Delete ${title} from YouTube`}
        title="Delete from YouTube"
        onClick={() => setOpen(true)}
      >
        <Trash2 size={15} aria-hidden="true" />
      </button>
      {open && (
        <UnuploadWindow
          open
          videos={[{id, title}]}
          onClose={() => setOpen(false)}
          onDone={() => {
            setOpen(false);
            router.refresh();
          }}
        />
      )}
    </>
  );
}
