import { usePathname } from "next/navigation";

/** The page's path without a slash at the end, which it has when built as plain files. */
export function usePagePath() {
  return usePathname().replace(/(.)\/$/, "$1");
}
