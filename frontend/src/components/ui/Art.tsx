export default function Art({ viewBox = "0 0 260 188", className }: { viewBox?: string; className?: string }) {
  return (
    <svg className={className} viewBox={viewBox} fill="none" stroke="#a9c8ef" aria-hidden="true">
      <circle cx="160" cy="68" r="56" fill="#2a5580" strokeOpacity=".5" />
      <circle cx="160" cy="68" r="72" strokeOpacity=".3" /><circle cx="160" cy="68" r="88" strokeOpacity=".2" />
      <circle cx="220" cy="29" r="5" fill="#74d3ba" stroke="none" /><circle cx="93" cy="101" r="4" fill="#a9c8ef" stroke="none" />
      <path d="M118 62l42-21 42 21-42 21zM135 72v20c12 13 38 13 50 0V72M202 62v24M78 22h12M84 16v12M222 116h12M228 110v12" strokeWidth="2" />
    </svg>
  );
}
