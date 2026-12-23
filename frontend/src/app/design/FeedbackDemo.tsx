import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ErrorMessage } from '@/components/ErrorMessage';
import { fieldProblemText } from '@/lib/error-text';
import { FEEDBACK, SECTIONS } from './content';
import { GallerySection } from './GallerySection';

const EMAIL_PROBLEM = { field: 'email', code: 'Email', message: 'must be an email address' };

export function FeedbackDemo() {
  return (
    <>
      <GallerySection title={SECTIONS.fieldError}>
        <div className="grid gap-2 px-4">
          <label htmlFor="email" className="text-secondary font-[650]">
            {FEEDBACK.emailLabel}
          </label>
          <input
            id="email"
            type="email"
            defaultValue={FEEDBACK.email}
            aria-invalid="true"
            aria-describedby="email-error"
            className="min-h-12 rounded-large bg-fill px-3.5 ring-[1.5px] ring-error ring-inset"
          />
          <ErrorMessage id="email-error">{fieldProblemText(EMAIL_PROBLEM)}</ErrorMessage>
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
