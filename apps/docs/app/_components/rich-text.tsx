/** Plain text where `backticks` mark code, as the component descriptions are written. */
export function RichText({ children }: { children: string }) {
  return children.split(/(`[^`]+`)/).map((part, index) =>
    part.startsWith("`") && part.endsWith("`") ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: the text never changes order
      <code key={index}>{part.slice(1, -1)}</code>
    ) : (
      part
    ),
  );
}

/** The same text without the backticks, for page titles and meta descriptions. */
export function plainText(text: string) {
  return text.replace(/`([^`]+)`/g, "$1");
}
