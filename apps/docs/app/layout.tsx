import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { Providers } from "~/app/_components/providers";
import { isPublic, siteUrl } from "~/app/_lib/site";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  // Only a stand-in until the site has an address.
  metadataBase: new URL(siteUrl ?? "http://localhost:3000"),
  ...(isPublic ? {} : { robots: { index: false, follow: false } }),
  title: "Eira — motion-first React components",
  description:
    "Eira is a React design system with motion built in, distributed as a shadcn-compatible registry.",
};

// Applies the saved or system theme before first paint to avoid a flash.
const themeScript = `(() => {
  try {
    const saved = localStorage.getItem("eira-theme");
    const dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", dark);
  } catch {}
})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased motion-safe:scroll-smooth`}
    >
      <body>
        <Script id="eira-theme" strategy="beforeInteractive">
          {themeScript}
        </Script>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
