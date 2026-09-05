export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <span className="text-2xl font-bold text-text-primary">
            TradeDiary
          </span>
        </div>
        <div className="rounded-card border border-border bg-surface p-6">
          {children}
        </div>
      </div>
    </div>
  );
}
