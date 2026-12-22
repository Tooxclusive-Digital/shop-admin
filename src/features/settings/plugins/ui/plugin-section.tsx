/** A titled block on a plugin's page: its name on the left, as on the
 * settings forms, above it on a small screen. */
export function PluginSection({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="grid scroll-mt-24 gap-x-12 gap-y-3 py-7 lg:grid-cols-[240px_minmax(0,1fr)]"
    >
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      <div className="min-w-0 space-y-3">{children}</div>
    </section>
  );
}
