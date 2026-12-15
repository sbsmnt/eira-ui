import { cn } from "@eira/ui/lib/utils";
import {
  contrastRatio,
  isInSrgbGamut,
  type Oklch,
  parseOklch,
  rateContrast,
} from "@eira/ui/theme/color";
import type { TokenSet } from "@eira/ui/theme/generate";

const pairs = [
  ["foreground", "background"],
  ["muted-foreground", "background"],
  ["surface-foreground", "surface"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["destructive-foreground", "destructive"],
  ["primary", "background"],
] as const;

const fallback: Oklch = { l: 0, c: 0, h: 0 };

/** WCAG contrast for every text/background pair the components rely on. */
export function ContrastTable({ tokens, mode }: { tokens: TokenSet; mode: "light" | "dark" }) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <table className="w-full text-sm">
        <caption className="border-b bg-muted px-3 py-2 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Contrast · {mode}
        </caption>
        <thead className="sr-only">
          <tr>
            <th>Pair</th>
            <th>Ratio</th>
            <th>Rating</th>
          </tr>
        </thead>
        <tbody>
          {pairs.map(([text, background]) => {
            const textValue = tokens[text] ?? "";
            const backgroundValue = tokens[background] ?? "";
            const textColor = parseOklch(textValue) ?? fallback;
            const backgroundColor = parseOklch(backgroundValue) ?? fallback;
            const ratio = contrastRatio(textColor, backgroundColor);
            const rating = rateContrast(ratio);
            const outOfGamut = !isInSrgbGamut(textColor) || !isInSrgbGamut(backgroundColor);

            return (
              <tr key={`${text}-${background}`} className="border-b last:border-b-0">
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="grid size-7 shrink-0 place-items-center rounded-md border text-xs font-semibold"
                      style={{ background: backgroundValue, color: textValue }}
                      aria-hidden
                    >
                      Aa
                    </span>
                    <span className="font-mono text-xs">
                      {text} <span className="text-muted-foreground">on</span> {background}
                      {outOfGamut && (
                        <span className="ml-1.5 text-muted-foreground" title="Outside sRGB">
                          · P3
                        </span>
                      )}
                    </span>
                  </div>
                </td>
                <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                  {ratio.toFixed(2)}
                </td>
                <td className="w-24 px-3 py-2 text-right">
                  <span
                    className={cn(
                      "inline-block rounded-full px-2 py-0.5 text-xs font-medium",
                      rating === "Fail" && "bg-destructive/15 text-destructive",
                      rating === "AA Large" && "bg-amber-500/15 text-amber-700 dark:text-amber-400",
                      (rating === "AA" || rating === "AAA") &&
                        "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
                    )}
                  >
                    {rating}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
