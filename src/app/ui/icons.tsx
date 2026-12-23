/* The few signs the app uses. Everything else is a word, because a word is never guessed at.
   Solid and square-ended, so they hold up on a cheap screen in daylight. */
import type { ReactNode } from "react";

type Size = { size?: number; className?: string };

const Sign = ({ size = 24, className, children }: Size & { children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" className={className} aria-hidden="true" focusable="false">
    {children}
  </svg>
);

export const MicSign = (p: Size) => (
  <Sign {...p}>
    <path d="M12 2a3.9 3.9 0 0 0-3.9 3.9v5.7a3.9 3.9 0 0 0 7.8 0V5.9A3.9 3.9 0 0 0 12 2Z" />
    <path d="M4.4 10.4h2.5v1.2a5.1 5.1 0 0 0 10.2 0v-1.2h2.5v1.2a7.6 7.6 0 0 1-6.35 7.5V22h-2.5v-2.9a7.6 7.6 0 0 1-6.35-7.5Z" />
  </Sign>
);
export const BackSign = (p: Size) => (
  <Sign {...p}>
    <path d="m11 4 1.85 1.85-4.8 4.8H21v2.7H8.05l4.8 4.8L11 20l-8-8Z" />
  </Sign>
);
export const CloseSign = (p: Size) => (
  <Sign {...p}>
    <path d="m5.6 3.8 6.4 6.4 6.4-6.4 1.8 1.8-6.4 6.4 6.4 6.4-1.8 1.8-6.4-6.4-6.4 6.4-1.8-1.8 6.4-6.4-6.4-6.4Z" />
  </Sign>
);
export const TickSign = (p: Size) => (
  <Sign {...p}>
    <path d="m9.3 19.4-6.6-6.6 2-2 4.6 4.6L19.3 5.4l2 2Z" />
  </Sign>
);
/** Beside the shop's name: there is more than one to pick from. */
export const MoreSign = (p: Size) => (
  <Sign {...p}>
    <path d="M4.5 8.5h15L12 17Z" />
  </Sign>
);
/** Takes the last figure away. */
export const EraseSign = (p: Size) => (
  <Sign {...p}>
    <path d="M8.4 4.5H22v15H8.4L2 12Zm1.9 4.9 2.6 2.6-2.6 2.6 1.7 1.7 2.6-2.6 2.6 2.6 1.7-1.7-2.6-2.6 2.6-2.6-1.7-1.7-2.6 2.6L12 7.7Z" />
  </Sign>
);
