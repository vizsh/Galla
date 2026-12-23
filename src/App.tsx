import { Suspense, lazy, useCallback, useState } from "react";
import { MotionConfig } from "motion/react";
import { Hero } from "./components/hero/Hero";
import { Nav } from "./components/Nav";

const below = import("./components/Rest");
const Rest = lazy(() => below);

export default function App() {
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  return (
    <MotionConfig reducedMotion="user">
      <a className="skip" href="#main">
        Skip to the page
      </a>
      <Nav ready={ready} />
      <main id="main">
        <Hero />
        <Suspense fallback={<div style={{ minHeight: "100vh" }} />}>
          <Rest onReady={onReady} />
        </Suspense>
      </main>
    </MotionConfig>
  );
}
