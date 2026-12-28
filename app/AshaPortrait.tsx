export function AshaPortrait({ size }: { size: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{ borderRadius: "50%", flexShrink: 0, background: "#ffdf99" }}
    >
      <path fill="#282132" d="M15 83C28 62 8 11 49 10C92 8 73 63 86 83Z" />
      <path fill="#118376" d="M6 100Q10 76 39 72H61Q90 76 94 100" />
      <path fill="#ffeecb" d="M35 73L50 91L65 73L57 71H43Z" />
      <path fill="#bc6544" d="M41 59V74L50 82L59 74V59" />
      <g fill="#dc895f">
        <ellipse cx="27" cy="47" rx="6" ry="8" />
        <ellipse cx="73" cy="47" rx="6" ry="8" />
        <path d="M27 39Q47 34 56 20Q60 31 73 37V45C73 76 31 80 27 47Z" />
      </g>
      <path
        fill="none"
        stroke="#382332"
        strokeWidth="2.5"
        strokeLinecap="round"
        d="M34 40Q38 37 43 39M57 39Q62 37 66 40"
      />
      <g fill="#261e29">
        <ellipse cx="39" cy="46" rx="2.2" ry="3" />
        <ellipse cx="61" cy="46" rx="2.2" ry="3" />
      </g>
      <path d="M43 56Q50 59 57 56Q50 66 43 56" fill="#fff6df" />
      <g fill="#ffcb58">
        <circle cx="26" cy="55" r="3" />
        <circle cx="74" cy="55" r="3" />
      </g>
      <path
        d="M32 74L40 89L50 82L60 89L68 74L61 71L50 82L39 71Z"
        fill="#a0e1ca"
      />
    </svg>
  );
}
