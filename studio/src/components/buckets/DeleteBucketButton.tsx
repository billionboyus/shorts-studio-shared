'use client';
/** Deletes a bucket after an inline "Are you sure?", then goes back to Buckets (its videos stay). */
import {Trash} from 'lucide-react';
import {useRouter} from 'next/navigation';
import {deleteBucket} from '@/components/library/library-api';
import {ConfirmButton} from '@/components/ui/ConfirmButton';
import {paths} from '@/lib/paths';

export function DeleteBucketButton({id, name}: {id: string; name: string}) {
  const router = useRouter();
  return (
    <ConfirmButton
      className="btn btn-secondary"
      label={
        <>
          <Trash size={15} aria-hidden="true" />
          Delete bucket
        </>
      }
      question={`Delete “${name}”? Its videos stay in the Library.`}
      confirmLabel="Delete bucket"
      action={() => deleteBucket(id)}
      onDone={() => {
        router.push(paths.buckets);
        router.refresh();
      }}
    />
  );
}
