import { C } from "./goods";

/** The red cloth khata every shop already knows, large enough to hold a phone. */
export function Khata() {
  return (
    <svg className="khata" viewBox="0 0 620 1120" aria-hidden="true" focusable="false">
      {/* The pages, a little out of line */}
      <path d="M44 34h548a14 14 0 0 1 14 14v1046H44z" fill="#d9deee" />
      <path d="M38 28h546a14 14 0 0 1 14 14v1048H38z" fill="#f1f3fa" />
      <path d="M32 22h546a14 14 0 0 1 14 14v1050H32z" fill="#fff" />
      <path d="M22 12h540a18 18 0 0 1 18 18v1078H22a18 18 0 0 1-18-18V30a18 18 0 0 1 18-18z" fill={C.red} />
      <path d="M22 12h44v1096H22a18 18 0 0 1-18-18V30a18 18 0 0 1 18-18z" fill={C.redD} />
      <path d="M66 12v1096" stroke="#5e0d14" strokeOpacity={0.5} strokeWidth={3} />
      <g fill="none" stroke={C.goldL}>
        <rect x={88} y={36} width={470} height={1048} rx={10} strokeWidth={5} />
        <rect x={100} y={48} width={446} height={1024} rx={5} strokeWidth={2} />
      </g>
      <text x={323} y={101} textAnchor="middle" lang="hi" className="khata-name">
        गल्ला
      </text>
    </svg>
  );
}
