"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { componentPages } from "~/app/_components/component-pages";

/**
 * Components used to be sections of the home page, so old links look like /#accordion.
 * Sends those on to the component's own page, and scrolls to any other section named in the
 * address once the page has laid out, since client-side navigation doesn't always do it.
 */
export function LegacyAnchors() {
  const router = useRouter();
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    if (componentPages.some((page) => page.slug === id)) {
      router.replace(`/components/${id}`);
      return;
    }
    const frame = requestAnimationFrame(() =>
      document.getElementById(id)?.scrollIntoView({ block: "start" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [router]);
  return null;
}
