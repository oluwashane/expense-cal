import { EditorialFeaturesSection } from './EditorialFeaturesSection';
import { HeroSection } from './HeroSection';
import { HowItWorksSection } from './HowItWorksSection';
import { LandingFooter } from './LandingFooter';
import { LandingNavbar } from './LandingNavbar';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <LandingNavbar />
      <main>
        <HeroSection />
        <EditorialFeaturesSection />
        <HowItWorksSection />
      </main>
      <LandingFooter />
    </div>
  );
}
