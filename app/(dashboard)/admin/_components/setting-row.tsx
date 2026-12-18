export function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid items-start gap-2 py-4 md:grid-cols-[12.5rem_minmax(0,1fr)] md:gap-8">
      <div className="text-sm text-wp-heading md:pt-1.5">{label}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
