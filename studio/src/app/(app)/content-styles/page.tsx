/** /content-styles: the styles the render kit makes Shorts in, named after their source channels. */
import {Layers} from 'lucide-react';
import {ContentStyleCard} from '@/components/styles/ContentStyleCard';
import {EmptyState} from '@/components/ui/EmptyState';
import {PageHeader} from '@/components/ui/PageHeader';
import {requirePageUser} from '@/lib/auth-guard';
import {contentStyles} from '@/services/content-styles.service';

export default async function ContentStylesPage() {
  await requirePageUser();
  const styles = await contentStyles();
  return (
    <>
      <PageHeader
        title="Content styles"
        description="The formats we make Shorts in, each named after the channel we learned it from."
      />
      {styles.length ? (
        <div className="style-grid">
          {styles.map(style => (
            <ContentStyleCard key={style.id} style={style} />
          ))}
        </div>
      ) : (
        <EmptyState
          large
          icon={Layers}
          title="No content styles"
          text="Add styles to channel-shorts/styles/styles.json."
        />
      )}
    </>
  );
}
