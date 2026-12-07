// Bar heights in px, symmetric around the centre.
const BARS = [6, 10, 16, 12, 22, 30, 20, 36, 28, 44, 28, 36, 20, 30, 22, 12, 16, 10, 6];

const MINT = [82, 228, 188];
const BLUE = [128, 167, 255];

function barColor(index: number) {
  const ratio = index / (BARS.length - 1);
  const channels = MINT.map((from, i) => Math.round(from + (BLUE[i] - from) * ratio));
  return `rgb(${channels.join(', ')})`;
}

/** Static Mint-to-Blue waveform used as brand decoration. It does not measure audio. */
export function DecorativeWave() {
  return (
    <div aria-hidden="true" className="flex h-12 items-center justify-center gap-1">
      {BARS.map((height, index) => (
        <span
          key={index}
          className="w-1 rounded-full"
          style={{ height, backgroundColor: barColor(index) }}
        />
      ))}
    </div>
  );
}
