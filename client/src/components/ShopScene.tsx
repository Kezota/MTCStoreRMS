import { useEffect, type ReactNode } from "react";
import { timeOfDay } from "../lib/timeOfDay";
import { cn } from "../lib/utils";
import { Logo } from "./Logo";

const Cloud = ({ className }: { className?: string }) => (
  <svg viewBox="0 -14 122 58" fill="#fff" className={className}>
    <path d="M22 44a18 18 0 0 1-2-36 27 27 0 0 1 48-1 20 20 0 0 1 30 12 13 13 0 0 1 4 25Z" />
  </svg>
);

// x, width and height of each building behind the shop
const BUILDINGS = [
  [0, 36, 48],
  [36, 54, 24],
  [90, 34, 30],
  [122, 28, 44],
  [148, 40, 26],
  [186, 26, 50],
  [210, 42, 34],
  [250, 30, 66],
  [278, 34, 48],
  [308, 32, 128],
  [338, 40, 96],
  [376, 28, 158],
  [402, 44, 112],
  [444, 30, 146],
  [472, 38, 104],
  [508, 34, 132],
  [540, 44, 84],
  [582, 30, 118],
  [610, 42, 70],
  [650, 34, 98],
  [682, 40, 56],
  [722, 34, 84],
  [756, 44, 40],
];

const Skyline = ({ night }: { night: boolean }) => (
  <svg
    viewBox="0 0 800 200"
    preserveAspectRatio="xMidYMax slice"
    className="absolute inset-x-0 bottom-2.5 h-[55%] w-full lg:bottom-[12vh]"
  >
    <g fill={night ? "#142a63" : "#fff"} opacity={night ? 0.75 : 0.5}>
      {BUILDINGS.map(([x, w, h]) => (
        <rect key={x} x={x} y={200 - h} width={w} height={h} />
      ))}
    </g>
    {night &&
      BUILDINGS.flatMap(([x, w, h], i) =>
        // A few lit windows per building, in a different spot on each
        [0, 1, 2].map((n) => {
          const y = 200 - h + 8 + ((i * 5 + n * 3) % 9) * 6;
          if (y > 190) return null;
          return (
            <rect
              key={`${x}-${n}`}
              x={x + 5 + ((i * 7 + n * 11) % (w - 13))}
              y={y}
              width="3"
              height="3.5"
              fill="#fde68a"
              opacity="0.7"
            />
          );
        }),
      )}
  </svg>
);

/** The sky behind the shop: sun and clouds by day, moon and stars at night. */
export const Sky = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => {
  const { sky, night } = timeOfDay();
  const top = sky[0];

  // The phone's status bar takes the color of the sky while this is on screen
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    const before = meta?.getAttribute("content");
    meta?.setAttribute("content", top);
    return () => {
      if (before) meta?.setAttribute("content", before);
    };
  }, [top]);

  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{ background: `linear-gradient(${sky[0]}, ${sky[1]})` }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {night ? (
          <>
            <svg
              viewBox="0 0 400 300"
              preserveAspectRatio="xMidYMin slice"
              fill="#fff"
              className="absolute inset-0 h-full w-full"
            >
              {/* Placed around the greeting, never behind its letters */}
              {[
                [30, 28, 1.4],
                [92, 14, 1],
                [128, 9, 1.2],
                [176, 12, 1],
                [214, 8, 1.4],
                [262, 66, 1.3],
                [300, 12, 1],
                [330, 72, 1.2],
                [376, 96, 1.5],
                [388, 30, 1.2],
                [10, 96, 1],
                [170, 134, 1.2],
                [196, 122, 1],
                [240, 132, 1.4],
                [282, 118, 1],
                [5, 160, 1.3],
              ].map(([cx, cy, r]) => (
                <circle
                  key={`${cx}-${cy}`}
                  cx={cx}
                  cy={cy}
                  r={r}
                  opacity="0.8"
                />
              ))}
            </svg>
            <svg
              viewBox="0 0 60 60"
              className="absolute right-[9%] top-[9%] w-14 lg:w-20"
            >
              <path
                d="M40 4a26 26 0 1 0 16 36A22 22 0 0 1 40 4Z"
                fill="#fde68a"
              />
            </svg>
          </>
        ) : (
          <>
            <div className="absolute right-[9%] top-[9%] h-14 w-14 rounded-full bg-[#fff3c4] shadow-[0_0_0_12px_rgb(255_243_196/0.45),0_0_0_28px_rgb(255_243_196/0.25)] lg:h-20 lg:w-20" />
            <Cloud className="cloud absolute left-[52%] top-[21%] w-24 opacity-90 lg:left-[58%] lg:w-36" />
            <Cloud className="cloud cloud-slow absolute -left-6 top-[44%] w-20 opacity-75 lg:left-[40%] lg:top-[34%] lg:w-28" />
          </>
        )}
        <Skyline night={night} />
      </div>
      {children}
    </div>
  );
};

/** One phone in the window, standing on the display at y = 210. */
const Phone = ({
  x,
  h,
  color,
  lens = "#0f172a",
}: {
  x: number;
  h: number;
  color: string;
  lens?: string;
}) => (
  <g>
    <rect x={x} y={210 - h} width="21" height={h} rx="4" fill={color} />
    <circle cx={x + 6} cy={217 - h} r="2.4" fill={lens} />
    <circle cx={x + 6} cy={223.5 - h} r="2.4" fill={lens} />
  </g>
);

const Plant = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M12 232C2 226-1 214 2 204c8 4 11 14 10 28Z" fill="#047857" />
    <path d="M12 232c10-6 13-18 10-28-8 4-11 14-10 28Z" fill="#059669" />
    <path d="M12 232c-6-12-6-26 0-38 6 12 6 26 0 38Z" fill="#10b981" />
    <path d="M2 230h20l-3 20H5Z" fill="#b45309" />
    <rect y="228" width="24" height="5" rx="1.5" fill="#92400e" />
  </g>
);

const STRIPES = [0, 1, 2, 3, 4, 5, 6, 7];

/** The shop itself. The bottom edge of the drawing is the street. */
export const Shop = ({ className }: { className?: string }) => {
  const { night } = timeOfDay();
  const glass = night ? "#ffe7a3" : "#d6ebff";
  const wall = night ? "#c9d4ea" : "#f8fafc";
  const base = night ? "#8c9cc0" : "#cbd5e1";

  return (
    <svg viewBox="0 0 360 250" aria-hidden="true" className={className}>
      {/* Building */}
      <rect x="22" y="30" width="316" height="220" fill={wall} />
      <rect x="14" y="22" width="332" height="10" rx="2" fill={base} />

      {/* Sign */}
      <rect x="22" y="32" width="316" height="54" fill="#1d4ed8" />
      <g color="#fff">
        <Logo x="96" y="42" width="72" height="34.5" />
      </g>
      <text x="180" y="73" fontSize="29" fontWeight="700" fill="#fff">
        Store
      </text>

      {/* Window */}
      <rect x="38" y="116" width="188" height="106" rx="3" fill="#1e3a8a" />
      <rect x="43" y="121" width="178" height="96" fill={glass} />
      {!night && (
        <path
          d="M58 217 98 121h20L78 217ZM128 217l40-96h8l-40 96Z"
          fill="#fff"
          opacity="0.45"
        />
      )}
      {[84, 132, 180].map((x) => (
        <g key={x}>
          <path d={`M${x} 121v18`} stroke="#334155" strokeWidth="1.5" />
          {night && (
            <path
              d={`M${x - 9} 149h18l14 61h-46Z`}
              fill="#fff"
              opacity="0.45"
            />
          )}
          <path d={`M${x} 137l9 12h-18Z`} fill="#334155" />
        </g>
      ))}
      <Phone x={51} h={42} color="#1a1a1a" lens="#94a3b8" />
      <Phone x={78} h={37} color="#60a5fa" />
      <Phone x={105} h={44} color="#fff" />
      <Phone x={132} h={39} color="#1e3a8a" lens="#93c5fd" />
      <Phone x={159} h={43} color="#94a3b8" />
      <Phone x={186} h={38} color="#1a1a1a" lens="#94a3b8" />
      <rect x="43" y="210" width="178" height="7" fill="#fff" />
      <rect x="22" y="228" width="316" height="22" fill={base} />

      {/* Door */}
      <rect x="244" y="116" width="78" height="134" rx="3" fill="#1e3a8a" />
      <rect x="250" y="122" width="66" height="122" fill={glass} />
      {!night && (
        <path d="M256 244l34-122h14l-34 122Z" fill="#fff" opacity="0.45" />
      )}
      <path
        d="M268 146l15-12 15 12"
        fill="none"
        stroke="#334155"
        strokeWidth="1.5"
      />
      <rect x="260" y="146" width="46" height="20" rx="4" fill="#047857" />
      <text
        x="283"
        y="160.5"
        textAnchor="middle"
        fontSize="12"
        fontWeight="700"
        fill="#fff"
      >
        BUKA
      </text>
      <rect x="255" y="184" width="4" height="26" rx="2" fill="#1e3a8a" />

      {/* Awning, over the top of the window and the door */}
      <rect
        x="12"
        y="100"
        width="336"
        height="26"
        fill="#0f172a"
        opacity="0.12"
      />
      {STRIPES.map((i) => (
        <path
          key={i}
          d={`M${12 + i * 42} 84h42v22a21 13 0 0 1-42 0Z`}
          fill={i % 2 ? "#fff" : "#3b82f6"}
        />
      ))}
      <rect x="12" y="82" width="336" height="5" fill="#1e3a8a" />

      <Plant x={6} />
      <Plant x={330} />
    </svg>
  );
};
