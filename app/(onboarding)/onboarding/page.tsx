export const dynamic = "force-dynamic";

import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";

export const metadata = {
  title: "Welcome — TradeDiary",
};

export default function OnboardingPage() {
  return <OnboardingWizard />;
}
