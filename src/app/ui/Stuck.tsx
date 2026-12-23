import { useWords } from "./kit.tsx";

/** The records are on this phone but the browser won't open them. Starting empty would look as if they were gone. */
export function Stuck() {
  const { w } = useWords();
  return (
    <main className="stuck">
      <h1 className="h1">{w("stuck")}</h1>
      <p>{w("stuck_sub")}</p>
      <button type="button" className="b b-main" onClick={() => location.reload()}>
        {w("try_again")}
      </button>
    </main>
  );
}
