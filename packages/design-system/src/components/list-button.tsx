import { Check, Plus } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import type { GameList } from "../types";
import { Button } from "./button";

export const LISTS: { id: GameList; label: string }[] = [
  { id: "playing", label: "Gram" },
  { id: "wishlist", label: "Chcę zagrać" },
  { id: "done", label: "Ukończone" },
  { id: "dropped", label: "Porzucone" },
];

type ListButtonProps = {
  value: GameList | null;
  onChange?: (value: GameList | null) => void;
  onOpenChange?: (open: boolean) => void;
  size?: "sm" | "md";
  disabled?: boolean;
};

export function ListButton({ value, onChange, onOpenChange, size = "sm", disabled }: ListButtonProps) {
  const current = LISTS.find((list) => list.id === value);

  return (
    <DropdownMenu.Root modal={false} onOpenChange={onOpenChange}>
      <DropdownMenu.Trigger asChild>
        <Button size={size} variant={current ? "outline" : "secondary"} disabled={disabled}>
          {current ? <Check aria-hidden className="size-4" /> : <Plus aria-hidden className="size-4" />}
          {current ? current.label : "Dodaj do listy"}
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={8} collisionPadding={8} className="z-[45] min-w-52 rounded-md bg-popover p-1.5 text-popover-foreground shadow-pop ring-1 ring-border">
          <DropdownMenu.RadioGroup value={value ?? ""}>
            {LISTS.map((list) => (
              <DropdownMenu.RadioItem
                key={list.id}
                value={list.id}
                onSelect={() => onChange?.(list.id === value ? null : list.id)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[10px] px-3 py-2.5 text-left text-sm font-medium outline-none data-[highlighted]:bg-accent pointer-coarse:py-3"
              >
                {list.label}
                <DropdownMenu.ItemIndicator>
                  <Check aria-hidden className="size-4" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
