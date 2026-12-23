/* Letters for scripts the app's own screens don't use load when someone first types them. */
const SCRIPTS: [RegExp, () => Promise<unknown>][] = [
  [/[\u0980-\u09ff]/, () => import("@fontsource-variable/anek-bangla/wght.css")],
  [/[\u0a00-\u0a7f]/, () => import("@fontsource-variable/anek-gurmukhi/wght.css")],
  [/[\u0b80-\u0bff]/, () => import("@fontsource-variable/anek-tamil/wght.css")],
  [/[\u0c00-\u0c7f]/, () => import("@fontsource-variable/anek-telugu/wght.css")],
  [/[\u0c80-\u0cff]/, () => import("@fontsource-variable/anek-kannada/wght.css")],
  [/[\u0d00-\u0d7f]/, () => import("@fontsource-variable/anek-malayalam/wght.css")],
];

export function fontsFor(text: string) {
  for (const [letters, load] of SCRIPTS) if (letters.test(text)) load().catch(() => {});
}
