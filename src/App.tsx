import { MotionConfig } from "motion/react";
import { Binding } from "./components/Binding";
import { Hero } from "./components/Hero";
import { InkFilters } from "./components/Ink";
import { Close, FinePrint, Footer, Investors, Limits } from "./components/sections/Back";
import { Khate } from "./components/sections/Khate";
import { How, Morning, Why } from "./components/sections/Story";
import { LegendProvider, OpeningProvider } from "./components/state";

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <OpeningProvider>
        <LegendProvider>
          <a className="skip" href="#main">
            Skip to the page
          </a>
          <InkFilters />
          <Binding />
          <main id="main">
            <div className="sheet">
              <Hero />
              <Why />
              <How />
              <Morning />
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
        </LegendProvider>
      </OpeningProvider>
    </MotionConfig>
  );
}
