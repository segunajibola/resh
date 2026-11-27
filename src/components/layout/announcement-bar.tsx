/** Thin promotional strip above the header. Message comes from store settings (admin-editable). */
export function AnnouncementBar({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="bg-charcoal text-ivory">
      <p className="container-luxe py-2.5 text-center text-[0.6875rem] tracking-[0.14em] uppercase">{message}</p>
    </div>
  );
}
