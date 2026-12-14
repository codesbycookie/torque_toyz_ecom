import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";
import { Hint } from "@/core/utils/tooltip.util";

export const useLocationColumns = (locations) => {
  return [
    {
      accessorKey: "state",
      header: () => Hint("State", "State name"),
      cell: ({ row }) => <button
          type="button"
          onClick={() => locations.openViewSlabs(row.original)}
          className="font-semibold text-foreground hover:underline cursor-pointer text-left transition-colors"
        >
          {row.getValue("state")}
        </button>,
    },
    {
      accessorKey: "code",
      header: () => Hint("Code", "Location code"),
      cell: ({ row }) => <span>{row.getValue("code")}</span>,
    },
    {
      accessorKey: "slabs",
      header: () => Hint("Slabs", "Number of tariff slabs configured"),
      cell: ({ row }) => <span>{row.original.slabs?.length || 0}</span>,
    },
    {
      accessorKey: "deliverable",
      header: () => Hint("Status", "Whether the location is deliverable"),
      cell: ({ row }) => (
        <Badge variant={row.getValue("deliverable") ? "default" : "outline"}>
          {row.getValue("deliverable") ? "Deliverable" : "Non-deliverable"}
        </Badge>
      ),
    },
    {
      accessorKey: "free_delivery",
      header: () => Hint("Free Delivery", "Waive shipping charges for this location"),
      cell: ({ row }) => {
        const location = row.original;
        const isFree = Boolean(location.free_delivery);
        return (
          <div className="flex items-center gap-2">
            <Switch
              checked={isFree}
              onCheckedChange={() => locations.toggleFreeDelivery(location)}
              aria-label={`Toggle free delivery for ${location.state}`}
            />
            <span className="text-xs text-muted-foreground">
              {isFree ? "Free" : "Standard"}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "actions",
      header: () => Hint("Actions", "More actions"),
      cell: ({ row }) => {
        const location = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-8">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => locations.openEdit(location)}>Edit</DropdownMenuItem>

              <DropdownMenuItem onClick={() => locations.openViewSlabs(location)}>
                View Slabs
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => locations.openDeliverableStatus(location._id, location.deliverable)}
              >
                {location.deliverable ? "Mark Non-Deliverable" : "Mark Deliverable"}
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() =>
                  locations.openFreeDeliveryStatus(
                    location._id,
                    Boolean(location.free_delivery),
                    location.state
                  )
                }
              >
                {location.free_delivery ? "Disable Free Delivery" : "Enable Free Delivery"}
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                variant="destructive"
                onClick={() => locations.openDelete(location._id, location.state)}
              >
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];
};