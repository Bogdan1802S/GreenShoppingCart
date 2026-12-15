import React from "react";

// Illustrations correspond only to bundled demo photos. Uploaded photos always take precedence.
const art = {
  0: [
    "#fdebea",
    <>
      <path d="M75 26Q74 12 87 10Q86 21 75 26" fill="#42a64b" />
      <circle cx="66" cy="48" r="24" fill="#d92a2a" />
      <circle cx="84" cy="48" r="24" fill="#e53935" />
    </>,
  ],
  1: [
    "#e3f1fc",
    <>
      <path
        d="M55 18L65 8H85L95 18"
        fill="#cfd8dc"
        stroke="#90a4ae"
        strokeWidth="1.5"
      />
      <rect
        x="55"
        y="18"
        width="40"
        height="52"
        rx="4"
        fill="white"
        stroke="#90a4ae"
        strokeWidth="1.5"
      />
      <path fill="#2196f3" d="M55 40H95V60H55Z" />
      <text
        x="75"
        y="54"
        textAnchor="middle"
        fill="white"
        fontSize="11"
        fontWeight="bold"
      >
        2,5%
      </text>
    </>,
  ],
  2: [
    "#fff1dc",
    <>
      <ellipse cx="75" cy="48" rx="34" ry="20" fill="#df9537" />
      <path
        d="M56 36l10 14m4-14 10 14m4-14 10 14"
        stroke="#ffe0ad"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </>,
  ],
  3: [
    "#fdebeb",
    <>
      <circle cx="75" cy="47" r="25" fill="#ed3735" />
      <path d="M63 24l12 6 12-6-7 10H70Z" fill="#389457" />
    </>,
  ],
  4: [
    "#fff8d4",
    <>
      <path d="M41 39L109 20V60H41Z" fill="#ffc125" />
      {[
        [57, 50],
        [65, 55],
        [81, 44],
        [93, 52],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="4" fill="#f7a622" />
      ))}
    </>,
  ],
  10: [
    "#fbe8e5",
    <>
      <path
        d="M81 43L105 52"
        stroke="#eceff1"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <ellipse
        cx="67"
        cy="43"
        rx="27"
        ry="18"
        transform="rotate(-24 67 43)"
        fill="#f7b39d"
      />
    </>,
  ],
  6: [
    "#fff5dc",
    <>
      <path d="M42 35Q85 79 102 20Q107 67 77 69Q51 72 42 35" fill="#ffbe24" />
      <path d="M98 27l5-10" stroke="#826036" strokeWidth="5" />
    </>,
  ],
  7: [
    "#e2f3f5",
    <>
      <path
        d="M41 43Q64 9 100 38L115 29V57L100 48Q64 77 41 43"
        fill="#f98366"
      />
      <circle cx="57" cy="41" r="3" fill="#8a4034" />
      <path d="M66 31q9 12 0 24" fill="none" stroke="#ffb69e" strokeWidth="3" />
    </>,
  ],
  8: [
    "#eff4de",
    <>
      <ellipse cx="75" cy="40" rx="31" ry="14" fill="#fff" />
      <path d="M40 40H110Q104 68 75 68Q46 68 40 40" fill="#72ae84" />
      <path d="M46 50H104" stroke="white" strokeWidth="3" />
    </>,
  ],
  9: [
    "#fff0d9",
    <>
      <path
        fill="#df8b29"
        d="M40 60Q36 18 75 18Q114 18 110 60L90 47Q75 40 60 47Z"
      />
      <path
        d="M52 27L62 47M98 27L88 47M70 18L72 45M80 18L78 45"
        stroke="#ffcf78"
        strokeWidth="4"
      />
    </>,
  ],
  11: [
    "#fff1e0",
    <g transform="rotate(18 75 44)">
      <path d="M60 13H90V73H60Z" fill="#ffbf34" />
      <path d="M66 13V73M75 13V73M84 13V73" stroke="#ffe08b" strokeWidth="3" />
      <path d="M58 36H92V52H58Z" fill="#d95338" />
    </g>,
  ],
  5: [
    "#e6f4df",
    <>
      <circle cx="60" cy="40" r="16" fill="#7abd5b" />
      <circle cx="85" cy="33" r="17" fill="#50a661" />
      <circle cx="98" cy="41" r="10" fill="#ed4941" />
      <circle cx="69" cy="35" r="8" fill="#ffbb34" />
      <path d="M40 43H110Q103 70 75 70Q47 70 40 43" fill="white" />
    </>,
  ],
};
export function ProductArt({ p, photos = false }) {
  const drawing = art[p.photo?.match(/^\/(\d+)\.jpg$/)?.[1]];
  if (!p.photo) return <div className="placeholder">Фото товара</div>;
  if (photos || !drawing)
    return <img className="product-art" src={p.photo} alt={p.name} />;
  return (
    <svg
      className="product-art"
      role="img"
      aria-label={p.name}
      viewBox="0 0 150 86"
      style={{ background: drawing[0] }}
    >
      {drawing[1]}
    </svg>
  );
}
