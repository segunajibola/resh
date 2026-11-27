/** Centred, narrow layout shared by sign-in / register / password pages. */
export function AuthShell({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="container-luxe flex justify-center py-16 lg:py-24">
      <div className="w-full max-w-md">
        <p className="eyebrow text-center">{eyebrow}</p>
        <h1 className="mt-3 text-center text-5xl leading-none">{title}</h1>
        {intro && <p className="mt-4 text-center text-sm text-taupe-deep">{intro}</p>}
        <div className="mt-10">{children}</div>
      </div>
    </div>
  );
}
