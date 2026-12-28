import { ImageResponse } from "next/og";
import { componentPages } from "~/app/_components/component-pages";
import { plainText } from "~/app/_components/rich-text";

/** The pictures shown when a page is shared, such as /og/button.png. */

export const dynamic = "force-static";
export const dynamicParams = false;

const pictures = new Map([
  ["eira", { title: "Components that feel alive.", text: "A motion-first React design system" }],
  ["icons", { title: "Animated icons", text: "Lucide icons whose parts move" }],
  ["themes", { title: "Theme playground", text: "Colour, corners and motion, tuned live" }],
  ["examples", { title: "Examples", text: "Full pages made with Eira's components" }],
  ["ai", { title: "Use with AI", text: "Teach your coding agent to build with Eira" }],
  ["faq", { title: "Common questions", text: "What Eira is, needs and costs" }],
  // The built-in font has no ⌘, and the build would go and download one that does.
  ...componentPages.map(
    ({ slug, title, description }) =>
      [
        `component-${slug}`,
        { title, text: plainText(description).replaceAll("⌘", "Cmd ") },
      ] as const,
  ),
]);

export function generateStaticParams() {
  return [...pictures.keys()].map((name) => ({ file: `${name}.png` }));
}

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const picture = pictures.get((await params).file.replace(/\.png$/, ""));
  if (!picture) return new Response("Not found", { status: 404 });
  const { title, text } = picture;
  const stones = [
    [2, 1, 6, "#f0f2f6"],
    [9, 1, 5, "#568ef9"],
    [2, 6, 9, "#f0f2f6"],
    [2, 11, 4, "#f0f2f6"],
    [7, 11, 7, "#f0f2f6"],
  ] as const;
  const mark = (unit: number, opacity = 1) =>
    stones.map(([x, y, width, color]) => (
      <div
        key={`${x} ${y}`}
        style={{
          position: "absolute",
          left: x * unit,
          top: y * unit,
          width: width * unit,
          height: 4 * unit,
          background: color,
          opacity,
        }}
      />
    ));
  return new ImageResponse(
    <div
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 72,
        overflow: "hidden",
        background: "#0b0e15",
        color: "#f0f2f6",
      }}
    >
      <div style={{ position: "absolute", display: "flex", right: 440, top: 60 }}>
        {mark(34, 0.07)}
      </div>
      <div style={{ display: "flex", alignItems: "center", fontSize: 36 }}>
        <div style={{ position: "relative", display: "flex", width: 60, height: 56 }}>
          {mark(3.5)}
        </div>
        eira
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: title.length > 22 ? 76 : 96, letterSpacing: -3, lineHeight: 1.1 }}>
          {title}
        </div>
        <div
          style={{ marginTop: 24, maxWidth: 960, fontSize: 34, lineHeight: 1.4, color: "#9aa3b5" }}
        >
          {text}
        </div>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
