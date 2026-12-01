import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Eye } from "lucide-react";
import { Hint } from "@/core/utils/tooltip.util";
import CopyButton from "@/components/ui/copy-button";
import { safetext } from "@/core/utils/safetext.util";

export const useCategoryColumns = (categories) => {
  return [
    {
      accessorKey: "name",
      header: () => Hint("Name", "Category name"),
      cell: ({ row }) => {
        const category = row.original;
        const firstImage = category.images?.[0];
        return (
          <div className="flex items-center gap-3">
            {firstImage ? (
              <img
                src={firstImage}
                alt={category.name}
                className="size-8 rounded-md object-cover border cursor-pointer shrink-0"
                onClick={() => categories.openView(category)}
              />
            ) : (
              <div className="size-8 rounded-md bg-muted border flex items-center justify-center shrink-0">
                <span className="text-xs text-muted-foreground">-</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => categories.openView(category)}
              className="font-semibold text-foreground hover:underline cursor-pointer text-left transition-colors"
            >
              {row.getValue("name")}
            </button>
          </div>
        );
      },
    },
    {
      accessorKey: "description",
      header: () => Hint("Description", "Category description"),
      cell: ({ row }) => {
        const description = row.getValue("description");
        return (
          <div className="flex items-center gap-1.5 font-mono text-xs">
            <span>{safetext(description, "No description provided")}</span>
          </div>
        );
      },
    },
    {
      id: "storefrontRoute",
      header: () => Hint("Route", "Copyable storefront route for hero banners"),
      cell: ({ row }) => {
        const category = row.original;
        const route = `/products?category=${category._id}`;
        return (
          <div className="flex items-center gap-1.5 font-mono text-xs max-w-[220px]">
            <span className="truncate text-muted-foreground" title={route}>
              {route}
            </span>
            <CopyButton
              text={route}
              label="Category Route"
              className="size-6 shrink-0"
              iconClassName="size-3"
            />
          </div>
        );
      },
    },
    {
      accessorKey: "active",
      header: () => Hint("Status", "Whether the category is active"),
      cell: ({ row }) => (
        <Badge
          className={
            row.getValue("active")
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 font-semibold"
              : "bg-muted text-muted-foreground"
          }
        >
          {row.getValue("active") ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      accessorKey: "actions",
      header: () => Hint("Actions", "More actions"),
      cell: ({ row }) => {
        const category = row.original;
        const isErased = Boolean(category.deleted);

        return (
          <div className="flex items-center gap-1 justify-end">
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-muted-foreground hover:text-foreground"
              onClick={() => categories.openView(category)}
              title="View Category Details"
            >
              <Eye className="size-4" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-8">
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => categories.openView(category)}>
                  <Eye className="mr-2 size-4" />
                  View Details
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => categories.openEdit(category)}>
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    categories.openActiveStatus(category._id, category.active)
                  }
                >
                  {category.active ? "Deactivate" : "Activate"}
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                {isErased ? (
                  <DropdownMenuItem
                    onClick={() => categories.openRetrieve(category._id)}
                  >
                    Retrieve
                  </DropdownMenuItem>
                ) : (
                  <>
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() =>
                        categories.openDelete(category._id, category.name)
                      }
                    >
                      Delete
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => categories.openErase(category._id)}
                    >
                      Erase Permanently
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];
};
