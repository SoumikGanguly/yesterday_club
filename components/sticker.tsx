export function Sticker({ place }: { place: string }) {
  const name = place.toLowerCase(),
    coast =
      /goa|kerala|bengal|odisha|puducherry|lakshadweep|andaman|maldives/.test(
        name,
      );
  const mountain =
    /ladakh|kashmir|himachal|uttarakhand|sikkim|arunachal|nepal/.test(name);
  return (
    <svg
      viewBox="0 0 210 144"
      aria-hidden
      style={{ maxWidth: 245, margin: "auto", transform: "rotate(-5deg)" }}
    >
      <rect
        x="4"
        y="4"
        rx="60"
        width="202"
        height="136"
        fill="#fffae8"
        stroke="#123e2d"
        strokeWidth="4"
      />
      <rect
        x="11"
        y="11"
        rx="54"
        width="188"
        height="122"
        fill={coast ? "#97caca" : mountain ? "#eeb871" : "#f4d6b7"}
        stroke="#123e2d"
        strokeWidth="2"
      />
      <circle cx={coast ? 136 : 81} cy="54" r="27" fill="#ca4025" />
      <g fill="#103e2b">
        {mountain ? (
          <>
            <path d="M22 93 72 45 95 68 125 28 190 93Z" />
            <path
              d="M102 62 125 30 151 58 127 48 122 56 117 47Z"
              fill="#f7efdf"
            />
          </>
        ) : coast ? (
          <>
            <path d="M21 94Q57 79 96 95T189 90V103H21ZM50 91Q72 68 70 44L73 42Q78 67 60 93ZM70 45Q53 30 36 49Q48 20 70 39Q77 17 103 32L76 43Q106 36 104 62L74 48Q61 48 46 71Q43 53 70 45Z" />
            <path stroke="#103e2b" strokeWidth="3" d="M95 77H181M105 83H168" />
          </>
        ) : (
          <path d="M19 99Q38 44 94 76Q136 24 191 99ZM91 60l27-21 27 21-27-10Z" />
        )}
      </g>
      <text
        x="105"
        y="118"
        textAnchor="middle"
        fill="#103e2b"
        fontSize="10"
        fontWeight="900"
        letterSpacing="2"
      >
        YESTERDAY CLUB
      </text>
    </svg>
  );
}
