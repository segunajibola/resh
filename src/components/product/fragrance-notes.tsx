import type { FragranceNotes as Notes } from "@/types/catalog";

const tiers = [
  { key: "top", label: "Top notes", hint: "The first impression" },
  { key: "heart", label: "Heart notes", hint: "The character" },
  { key: "base", label: "Base notes", hint: "What lingers" },
] as const;

export function FragranceNotes({ notes }: { notes: Notes }) {
  return (
    <dl className="grid gap-6 sm:grid-cols-3">
      {tiers.map((t) =>
        notes[t.key].length ? (
          <div key={t.key} className="border-t border-sand pt-4">
            <dt>
              <span className="text-[0.6875rem] uppercase tracking-eyebrow">{t.label}</span>
              <span className="mt-1 block text-xs text-taupe-deep">{t.hint}</span>
            </dt>
            <dd className="mt-3 font-serif text-xl leading-snug italic">{notes[t.key].join(", ")}</dd>
          </div>
        ) : null,
      )}
    </dl>
  );
}
