import { useEffect } from "react";
import "@fontsource-variable/anek-gujarati/wght.css";
import "../styles/day.css";
import "../styles/breath.css";
import "../styles/shop.css";
import "../styles/jury.css";
import { Board } from "./sections/Board";
import { Breath } from "./sections/Breath";
import { Day } from "./sections/Day";
import { Foot } from "./sections/Foot";
import { Jury } from "./sections/Jury";
import { Wont } from "./sections/Wont";

/** Everything below the first screen, in a file of its own so that the first screen need not wait for it. */
export default function Rest({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady();
    // A link to a section may have arrived before the section did.
    const id = decodeURIComponent(location.hash.slice(1));
    if (id && id !== "top") document.getElementById(id)?.scrollIntoView();
  }, [onReady]);

  return (
    <>
      <Day />
      <Breath />
      <Wont />
      <Board />
      <Jury />
      <Foot />
    </>
  );
}
