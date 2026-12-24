import type { ComponentProps } from "react";

import StackedList from "@/lib/components/lists/StackedList";
import EmptyComponent from "@/lib/components/ui/Empty";
import Loading from "@/lib/components/ui/Loading";

export default function ListLayout({
  isLoading = false,
  isEmpty = false,
  Search,
  Actions,
  Empty,
  Pagination,
  items,
}: {
  isLoading?: boolean;
  isEmpty?: boolean;
  Search: JSX.Element;
  Actions?: JSX.Element[];
  Empty: JSX.Element;
  Pagination: JSX.Element;
} & ComponentProps<typeof StackedList>) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col space-y-4 px-4 py-6">
      {/* RIMBA: on a phone the buttons go below the search box, each on one line */}
      <div className="flex flex-row flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-[12rem] flex-1">{Search}</div>
        {Actions && Actions.length > 0 && (
          <div className="flex shrink-0 flex-row items-center gap-x-4 whitespace-nowrap">
            {Actions.map((action, index) => (
              <div className="h-full" key={index}>
                {action}
              </div>
            ))}
          </div>
        )}
      </div>
      {isLoading ? (
        <EmptyComponent>
          <div className="p-8">
            <Loading />
          </div>
        </EmptyComponent>
      ) : isEmpty ? (
        Empty
      ) : (
        <StackedList items={items} />
      )}
      {Pagination}
    </div>
  );
}
