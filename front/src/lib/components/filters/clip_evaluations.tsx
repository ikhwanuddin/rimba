import FilterBadge, {
  NumberFilterBadge,
} from "@/lib/components/filters/FilterBadge";
import { type FilterDef } from "@/lib/components/filters/FilterMenu";
import { FloatFilter, TagFilter } from "@/lib/components/filters/Filters";
import { ScoreIcon, TagIcon } from "@/lib/components/icons";

import type { ClipEvaluationFilter } from "@/lib/types";
import { tagText } from "@/lib/i18n";

const clipEvaluationFilterDef: FilterDef<ClipEvaluationFilter>[] = [
  {
    field: "prediction_tag",
    name: "Predicted Tag",
    render: ({ value, clear }) => (
      <FilterBadge
        field="Predicted Tag"
        value={tagText(value.tag)}
        onRemove={clear}
      />
    ),
    selector: ({ setFilter }) => (
      <TagFilter
        onChange={(val) => setFilter("prediction_tag", { tag: val })}
      />
    ),
    description: "Select clips with a specific predicted tag.",
    icon: (
      <TagIcon className="inline-block mr-1 w-5 h-5 align-middle text-stone-500 dark:text-stone-400" />
    ),
  },
  {
    field: "annotation_tag",
    name: "True Tag",
    render: ({ value, clear }) => (
      <FilterBadge
        field="True Tag"
        value={tagText(value)}
        onRemove={clear}
      />
    ),
    selector: ({ setFilter }) => (
      <TagFilter onChange={(val) => setFilter("annotation_tag", val)} />
    ),
    description: "Select clips with a specific true tag.",
    icon: (
      <TagIcon className="inline-block mr-1 w-5 h-5 align-middle text-stone-500 dark:text-stone-400" />
    ),
  },
  {
    field: "score",
    name: "Score",
    selector: ({ setFilter }) => (
      <FloatFilter
        name="duration"
        onChange={(val) => setFilter("score", val)}
      />
    ),
    render: ({ value, clear }) => (
      <NumberFilterBadge field="Score" value={value} onRemove={clear} />
    ),
    icon: (
      <ScoreIcon className="inline-block mr-1 w-5 h-5 align-middle text-stone-500 dark:text-stone-400" />
    ),
  },
];

export default clipEvaluationFilterDef;
