'use client';
/** Opens a content style's analysis folder in Finder. */
import {FolderOpen} from 'lucide-react';
import {ApiButton} from '@/components/ui/ApiButton';
import {apiRequest} from '@/lib/api-client';

export function StyleFolderButton({styleId}: {styleId: string}) {
  return (
    <ApiButton
      className="btn btn-secondary btn-sm"
      action={() => apiRequest(`content-styles/${styleId}/reveal`, {body: {}})}
    >
      <FolderOpen size={14} aria-hidden="true" />
      Analysis folder
    </ApiButton>
  );
}
