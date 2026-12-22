import { MotionConfig } from "motion/react";
import { Binding } from "./components/Binding";
import { Hero } from "./components/Hero";
import { InkFilters } from "./components/Ink";
import { Close, FinePrint, Footer, Investors, Limits } from "./components/sections/Back";
import { Day } from "./components/sections/Day";
import { Khate } from "./components/sections/Khate";
import { Pipeline } from "./components/sections/Pipeline";
import { Why } from "./components/sections/Story";
import { KhataProvider, LegendProvider, OpeningProvider } from "./components/state";

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <OpeningProvider>
        <LegendProvider>
          <KhataProvider>
            <a className="skip" href="#main">
              Skip to the page
            </a>
            <InkFilters />
            <Binding />
            <main id="main">
              <div className="sheet">
                <Hero />
                <Why />
                <Pipeline />
                <Day />
                <Khate />
                <Limits />
                <Close />
              </div>
              <div className="sheet sheet-back">
                <Investors />
                <FinePrint />
              </div>
            </main>
            <Footer />
          </KhataProvider>
        </LegendProvider>
      </OpeningProvider>
    </MotionConfig>
  );
}
