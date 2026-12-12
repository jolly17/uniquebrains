import type { IconifyIcon } from "@iconify/react";
import castle from "@iconify-icons/fluent-emoji-flat/castle";
import clapperBoard from "@iconify-icons/fluent-emoji-flat/clapper-board";
import classicalBuilding from "@iconify-icons/fluent-emoji-flat/classical-building";
import deciduousTree from "@iconify-icons/fluent-emoji-flat/deciduous-tree";
import ferrisWheel from "@iconify-icons/fluent-emoji-flat/ferris-wheel";
import giraffe from "@iconify-icons/fluent-emoji-flat/giraffe";
import locomotive from "@iconify-icons/fluent-emoji-flat/locomotive";
import performingArts from "@iconify-icons/fluent-emoji-flat/performing-arts";

export const CATEGORY_EMOJI: Record<string, IconifyIcon> = {
  travel: locomotive,
  cinema: clapperBoard,
  theatre: performingArts,
  attractions: ferrisWheel,
  zoos: giraffe,
  gardens: deciduousTree,
  museums: classicalBuilding,
  heritage: castle,
};
