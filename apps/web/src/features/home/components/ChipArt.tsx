interface Props {
  /** The main colour of the chip. */
  color: string;
  /** Pixel size across. */
  size?: number;
  className?: string;
}

/** A poker chip, drawn for decoration: coloured body, striped edge, light inner ring. Hidden from screen readers. */
export function ChipArt({ color, size = 72, className }: Props) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <circle cx="50" cy="50" r="48" fill={color} />
      <circle
        cx="50"
        cy="50"
        r="43"
        fill="none"
        stroke="#fff"
        strokeWidth="9"
        strokeDasharray="17 16.8"
        opacity=".92"
      />
      <circle cx="50" cy="50" r="33" fill={color} stroke="#fff" strokeOpacity=".7" strokeWidth="2.5" />
      <circle cx="50" cy="50" r="22" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" />
      <circle cx="50" cy="50" r="48" fill="none" stroke="#000" strokeOpacity=".25" strokeWidth="2" />
    </svg>
  );
}
