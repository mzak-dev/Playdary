import { Skeleton } from "@playdary/design-system";

export const RowSkeletons = () => (
  <div aria-hidden className="flex flex-col gap-1">
    {[0, 1, 2].map((i) => (
      <div key={i} className="flex items-center gap-4 px-3 py-2.5">
        <Skeleton className="size-10 rounded-full" />
        <Skeleton className="h-4 flex-1" />
        <Skeleton className="h-[60px] w-[88px]" />
      </div>
    ))}
  </div>
);
