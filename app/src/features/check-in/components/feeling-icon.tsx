import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import type { Feeling } from '@/features/check-in/feelings';

/**
 * Hand-drawn feeling characters: a little heart with a face and a prop
 * (sparkles, "zz", a tear, a spinning ring…). Drawn on a 48 × 48 grid so
 * every icon shares the same proportions. Decorative.
 */

const INK = '#7A1520';
const ACCENT = '#D4534B';
const BODY = '#F7A49B';
const BODY_EDGE = '#E0756C';

// CareBeat's heart outline (32-unit grid), placed in the middle of the 48 grid.
const HEART =
  'M16 28.6 C 14.9 27.8 3.1 20.6 3.1 11.5 C 3.1 6.9 6.5 3.6 10.4 3.6 C 12.9 3.6 14.9 4.9 16 7 C 17.1 4.9 19.1 3.6 21.6 3.6 C 25.5 3.6 28.9 6.9 28.9 11.5 C 28.9 20.6 17.1 27.8 16 28.6 Z';

type Eyes = 'dot' | 'happy' | 'closed' | 'sleepy' | 'wide' | 'spiral' | 'sad' | 'angry' | 'squeeze';
type Mouth = 'smile' | 'bigSmile' | 'flat' | 'frown' | 'wavy' | 'open';
type Prop =
  | 'sparkles'
  | 'zz'
  | 'tear'
  | 'bolts'
  | 'sweat'
  | 'orbit'
  | 'flutter'
  | 'wind'
  | 'moon'
  | 'battery'
  | 'crack'
  | 'none';

const CHARACTERS: Record<
  Exclude<Feeling, 'swollen_feet'>,
  { eyes: Eyes; mouth: Mouth; prop: Prop }
> = {
  great: { eyes: 'happy', mouth: 'bigSmile', prop: 'sparkles' },
  fine: { eyes: 'dot', mouth: 'smile', prop: 'none' },
  calm: { eyes: 'closed', mouth: 'smile', prop: 'none' },
  tired: { eyes: 'sleepy', mouth: 'flat', prop: 'zz' },
  anxious: { eyes: 'wide', mouth: 'wavy', prop: 'sweat' },
  low: { eyes: 'sad', mouth: 'frown', prop: 'tear' },
  irritable: { eyes: 'angry', mouth: 'frown', prop: 'bolts' },
  palpitations: { eyes: 'wide', mouth: 'open', prop: 'flutter' },
  breathless: { eyes: 'dot', mouth: 'open', prop: 'wind' },
  dizzy: { eyes: 'spiral', mouth: 'wavy', prop: 'orbit' },
  slept_badly: { eyes: 'sleepy', mouth: 'frown', prop: 'moon' },
  low_energy: { eyes: 'sleepy', mouth: 'flat', prop: 'battery' },
  chest_pain: { eyes: 'squeeze', mouth: 'frown', prop: 'crack' },
};

const line = {
  stroke: INK,
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none',
};
const accentLine = { ...line, stroke: ACCENT };

function EyesShape({ eyes }: { eyes: Eyes }) {
  switch (eyes) {
    case 'dot':
      return (
        <>
          <Circle cx={19.5} cy={22} r={1.5} fill={INK} />
          <Circle cx={28.5} cy={22} r={1.5} fill={INK} />
        </>
      );
    case 'happy':
      return <Path d="M17.8 22.6 q1.7 -2.4 3.4 0 M26.8 22.6 q1.7 -2.4 3.4 0" {...line} />;
    case 'closed':
      return <Path d="M17.8 21.6 q1.7 1.9 3.4 0 M26.8 21.6 q1.7 1.9 3.4 0" {...line} />;
    case 'sleepy':
      return (
        <Path
          d="M17.8 22.4 h3.4 M26.8 22.4 h3.4 M18.2 22.4 q1.3 1.3 2.6 0 M27.2 22.4 q1.3 1.3 2.6 0"
          {...line}
        />
      );
    case 'wide':
      return (
        <>
          <Circle cx={19.5} cy={21.8} r={2.3} {...line} fill="#FFFFFF" />
          <Circle cx={28.5} cy={21.8} r={2.3} {...line} fill="#FFFFFF" />
          <Circle cx={19.5} cy={22.1} r={1} fill={INK} />
          <Circle cx={28.5} cy={22.1} r={1} fill={INK} />
        </>
      );
    case 'spiral':
      return (
        <Path
          d="M19.5 22 m-0.6 0 a0.6 0.6 0 1 1 1.2 0.2 a1.3 1.3 0 1 1 -2.4 -0.4 a2 2 0 1 1 3.8 0.6 M28.5 22 m-0.6 0 a0.6 0.6 0 1 1 1.2 0.2 a1.3 1.3 0 1 1 -2.4 -0.4 a2 2 0 1 1 3.8 0.6"
          {...line}
          strokeWidth={1.3}
        />
      );
    case 'sad':
      return (
        <>
          <Path d="M17.6 19.3 L 21 18.2 M27 18.2 L 30.4 19.3" {...line} />
          <Circle cx={19.5} cy={22.2} r={1.4} fill={INK} />
          <Circle cx={28.5} cy={22.2} r={1.4} fill={INK} />
        </>
      );
    case 'angry':
      return (
        <>
          <Path d="M17.6 18.3 L 21.2 19.7 M26.8 19.7 L 30.4 18.3" {...line} />
          <Circle cx={19.6} cy={22.2} r={1.4} fill={INK} />
          <Circle cx={28.4} cy={22.2} r={1.4} fill={INK} />
        </>
      );
    case 'squeeze':
      return <Path d="M17.8 20.8 l2.8 1.4 l-2.8 1.4 M30.2 20.8 l-2.8 1.4 l2.8 1.4" {...line} />;
  }
}

function MouthShape({ mouth }: { mouth: Mouth }) {
  switch (mouth) {
    case 'smile':
      return <Path d="M21 26.3 q3 2.8 6 0" {...line} />;
    case 'bigSmile':
      return (
        <Path
          d="M20.6 25.8 q3.4 4.6 6.8 0 z"
          fill={INK}
          stroke={INK}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
      );
    case 'flat':
      return <Path d="M21.6 27 h4.8" {...line} />;
    case 'frown':
      return <Path d="M21 28.2 q3 -2.6 6 0" {...line} />;
    case 'wavy':
      return <Path d="M20.4 27.4 q1.2 -1.3 2.4 0 t2.4 0 t2.4 0" {...line} />;
    case 'open':
      return <Ellipse cx={24} cy={27.4} rx={1.7} ry={2.1} fill={INK} />;
  }
}

function PropShape({ prop }: { prop: Prop }) {
  switch (prop) {
    case 'sparkles':
      return (
        <G fill={ACCENT}>
          <Path d="M8 9 l1.2 3 l3 1.2 l-3 1.2 l-1.2 3 l-1.2 -3 l-3 -1.2 l3 -1.2 z" />
          <Path d="M40 6 l0.9 2.2 l2.2 0.9 l-2.2 0.9 l-0.9 2.2 l-0.9 -2.2 l-2.2 -0.9 l2.2 -0.9 z" />
          <Path d="M41 31 l0.7 1.7 l1.7 0.7 l-1.7 0.7 l-0.7 1.7 l-0.7 -1.7 l-1.7 -0.7 l1.7 -0.7 z" />
        </G>
      );
    case 'zz':
      return <Path d="M33.5 7.5 h4 l-4 4.2 h4 M39.5 2.5 h3 l-3 3.2 h3" {...accentLine} />;
    case 'tear':
      return (
        <Path
          d="M17.2 24.6 q-1.6 2.6 0 3.6 q1.6 -1 0 -3.6 z"
          fill="#7FB3E8"
          stroke="#4A80C2"
          strokeWidth={0.8}
        />
      );
    case 'bolts':
      return (
        <Path d="M13 4.5 l-2.4 4.4 h3 l-2 4.2 M36.5 4.5 l-2.4 4.4 h3 l-2 4.2" {...accentLine} />
      );
    case 'sweat':
      return (
        <>
          <Path
            d="M35.6 15 q-1.8 2.9 0 4 q1.8 -1.1 0 -4 z"
            fill="#7FB3E8"
            stroke="#4A80C2"
            strokeWidth={0.8}
          />
          <Path d="M3.5 20 h5 M2.5 24 h6 M3.5 28 h4" {...accentLine} />
        </>
      );
    case 'orbit':
      return (
        <>
          <Ellipse cx={24} cy={10} rx={15} ry={3.6} {...accentLine} />
          <Circle cx={10.5} cy={11.2} r={1.6} fill={ACCENT} />
        </>
      );
    case 'flutter':
      return (
        <Path
          d="M8.5 17 q-3 7 0 14 M5 19 q-2.2 5 0 10 M39.5 17 q3 7 0 14 M43 19 q2.2 5 0 10"
          {...accentLine}
        />
      );
    case 'wind':
      return (
        <Path d="M37.5 19 h5.5 q2 0 2 -1.8 M38.5 23.5 h7 M37.5 28 h5 q2 0 2 1.8" {...accentLine} />
      );
    case 'moon':
      return <Path d="M41.5 4 a5.5 5.5 0 1 0 3.5 9.2 a4.4 4.4 0 1 1 -3.5 -9.2 z" fill={ACCENT} />;
    case 'battery':
      return (
        <>
          <Path d="M34 36 h10 v6 h-10 z M44 38 h1.4 v2 h-1.4" {...accentLine} />
          <Path d="M35.6 37.6 h2 v2.8 h-2 z" fill={ACCENT} />
        </>
      );
    case 'crack':
      return (
        <Path
          d="M13 15 l4 4 l-2.6 3 l4 3.6"
          stroke="#FFFFFF"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      );
    case 'none':
      return null;
  }
}

/** A foot seen from the side (toes to the right) with puff lines at the ankle, for swelling. */
function SwollenFoot() {
  return (
    <>
      <Path
        d="M15 6 H23 V21.5 Q23 24.6 26 26 L35.5 29.8 Q39.6 31.6 39 35 Q38.5 38 35 38 H14 Q11 38 11 35 V30.5 Q11 27.4 13.4 25.8 Q15 24.6 15 21.5 Z"
        fill={BODY}
        stroke={BODY_EDGE}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      {/* Toes and a highlight down the shin. */}
      <Path
        d="M33.5 34.5 v3 M36.6 33.6 v3.8"
        stroke={BODY_EDGE}
        strokeWidth={1.1}
        strokeLinecap="round"
      />
      <Path
        d="M17.6 9 V19"
        stroke="#FFFFFF"
        strokeOpacity={0.7}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <Path
        d="M8.6 22 q-3 4.5 0 9 M5.4 20.5 q-4 6 0 12 M27.4 18.5 q3.6 1.6 4 5.4 M29.6 15.4 q5.6 2.6 6 8.4"
        {...accentLine}
      />
    </>
  );
}

export function FeelingIcon({ feeling, size = 56 }: { feeling: Feeling; size?: number }) {
  if (feeling === 'swollen_feet') {
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <SwollenFoot />
      </Svg>
    );
  }
  const { eyes, mouth, prop } = CHARACTERS[feeling];
  const urgent = feeling === 'chest_pain';
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <G transform="translate(8 9)">
        <Path
          d={HEART}
          fill={urgent ? '#E5484D' : BODY}
          stroke={urgent ? '#B3262C' : BODY_EDGE}
          strokeWidth={1.2}
        />
        {/* Soft highlight on the upper lobe. */}
        <Path
          d="M6.5 9 q1.8 -3.8 5.6 -3.4"
          stroke="#FFFFFF"
          strokeOpacity={0.7}
          strokeWidth={1.6}
          strokeLinecap="round"
          fill="none"
        />
      </G>
      <EyesShape eyes={eyes} />
      <MouthShape mouth={mouth} />
      <PropShape prop={prop} />
    </Svg>
  );
}
