const ROWS = [1, 2, 3, 4];

/** Stands for a list of rows while it is loading; the label says what is awaited. */
export function FactsSkeleton({ label }: { label: string }) {
  return (
    <div role="status" className="px-4 pt-1.5">
      <span className="sr-only">{label}</span>
      {ROWS.map((row) => (
        <div key={row} aria-hidden="true" className="flex gap-3 border-b border-line py-[1.125rem]">
          <div className="size-6 rounded-small bg-fill" />
          <div className="h-6 w-1/2 rounded-small bg-fill" />
        </div>
      ))}
    </div>
  );
}
