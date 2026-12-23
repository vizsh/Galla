/* The few signs the page needs. Everything else is said in words. */
type Props = { size?: number; className?: string };
const sign = (d: string) =>
  function Sign({ size = 20, className }: Props) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
        <path d={d} />
      </svg>
    );
  };

export const PlaySign = sign("M6 3.500 20.500 12 6 20.500z");
export const PauseSign = sign("M5.500 4h4.500v16H5.500zM14 4h4.500v16H14z");
export const PlusSign = sign("M10.900 4h2.200v6.900H20v2.200h-6.900V20h-2.200v-6.900H4v-2.200h6.900z");
export const MinusSign = sign("M4 10.900h16v2.200H4z");
export const TickSign = sign("M9.600 18.600 3.200 12.200l2.100-2.100 4.300 4.300 9.100-9.100 2.100 2.100z");
