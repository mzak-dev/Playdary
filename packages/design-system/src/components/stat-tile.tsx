type StatTileProps = { value: string; label: string };

export const StatTile = ({ value, label }: StatTileProps) => (
  <div className="flex flex-1 flex-col gap-0.5 rounded-md bg-secondary px-3 py-3 sm:px-4">
    <span className="font-display text-xl leading-[26px] font-bold whitespace-nowrap tabular-nums">{value}</span>
    <span className="text-xs leading-4 font-medium text-muted-foreground">{label}</span>
  </div>
);
