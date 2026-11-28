import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

describe("cn", () => {
  it("keeps custom type-scale tokens next to text colors", () => {
    expect(cn("mt-2 text-display", "text-foreground")).toBe("mt-2 text-display text-foreground");
    expect(cn("text-headline-sm text-muted-foreground")).toBe("text-headline-sm text-muted-foreground");
  });
  it("still merges conflicting sizes and colors", () => {
    expect(cn("text-sm", "text-body-sm")).toBe("text-body-sm");
    expect(cn("text-primary", "text-danger")).toBe("text-danger");
  });
});
