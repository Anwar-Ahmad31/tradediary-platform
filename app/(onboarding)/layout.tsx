// Separate route group from (dashboard) on purpose: the dashboard layout
// redirects zero-trade/not-yet-onboarded users to /onboarding, and this
// group's layout is where they land — if /onboarding lived under
// (dashboard) it would inherit that same redirect and loop forever.
export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="mb-8 text-center">
          <span className="text-2xl font-bold text-text-primary">
            TradeDiary
          </span>
        </div>
        <div className="rounded-card border border-border bg-surface p-6 sm:p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
