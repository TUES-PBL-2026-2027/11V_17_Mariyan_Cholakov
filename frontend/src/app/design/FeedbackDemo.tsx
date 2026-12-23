import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { TextField } from '@/components/TextField';
import { fieldProblemText } from '@/lib/error-text';
import { FEEDBACK, SECTIONS } from './content';
import { GallerySection } from './GallerySection';

const EMAIL_PROBLEM = { field: 'email', code: 'Email', message: 'must be an email address' };

export function FeedbackDemo() {
  return (
    <>
      <GallerySection title={SECTIONS.fieldError}>
        <div className="px-4">
          <TextField
            label={FEEDBACK.emailLabel}
            type="email"
            defaultValue={FEEDBACK.email}
            error={fieldProblemText(EMAIL_PROBLEM)}
          />
        </div>
      </GallerySection>
      <GallerySection title={SECTIONS.emptyState}>
        <EmptyState
          title={FEEDBACK.emptyTitle}
          text={FEEDBACK.emptyText}
          action={<Button href="/design">{FEEDBACK.emptyAction}</Button>}
        />
      </GallerySection>
    </>
  );
}
