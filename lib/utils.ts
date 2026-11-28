import { createCn } from "cn/config";

/**
 * clsx + tailwind-merge. The custom type scale from app/globals.css
 * (--text-display, --text-headline-*, …) is registered as font sizes so that
 * e.g. cn("text-display", "text-foreground") keeps both classes instead of
 * treating the size token as a text color.
 */
export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["display", "headline-lg", "headline-lg-mobile", "headline-md", "headline-sm", "body-sm", "label-sm"] },
      ],
    },
  },
});
