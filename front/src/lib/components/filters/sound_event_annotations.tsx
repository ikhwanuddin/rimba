import FilterBadge from "@/lib/components/filters/FilterBadge";
import { type FilterDef } from "@/lib/components/filters/FilterMenu";
import { TagFilter } from "@/lib/components/filters/Filters";
import { TagIcon } from "@/lib/components/icons";

import type { SoundEventAnnotationFilter } from "@/lib/types";
import { tagText } from "@/lib/i18n";

const soundEventAnnotationFilterDef: FilterDef<SoundEventAnnotationFilter>[] = [
  {
    field: "tag",
    name: "Tag",
    render: ({ value, clear }) => (
      <FilterBadge
        field="Tag"
        value={tagText(value)}
        onRemove={clear}
      />
    ),
    selector: ({ setFilter }) => (
      <TagFilter onChange={(val) => setFilter("tag", val)} />
    ),
    description: "Select sound events that have a given tag",
    icon: (
      <TagIcon className="inline-block mr-1 w-5 h-5 align-middle text-stone-500 dark:text-stone-400" />
    ),
  },
];

export default soundEventAnnotationFilterDef;
