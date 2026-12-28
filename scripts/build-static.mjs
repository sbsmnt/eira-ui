/**
 * Builds the docs as plain files, for hosting that only serves files, and zips them.
 *
 *   SITE_URL=https://eira-ui.com pnpm build:static
 *
 * Unzip dist/eira-docs.zip into the folder the address points to. The .htaccess in it does what
 * next.config.ts does elsewhere; without one the site still works, but Markdown may download
 * instead of opening, and only the pages themselves ask search engines not to list them.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = path.join(root, "apps/docs/out");
const zip = path.join(root, "dist/eira-docs.zip");

const { isPublic, siteUrl } = await import("../apps/docs/app/_lib/site.ts");
if (!siteUrl) {
  console.error("Set SITE_URL to where the docs will be, such as https://eira-ui.com.");
  process.exit(1);
}

const run = (command, args, options) =>
  execFileSync(command, args, { cwd: root, stdio: "inherit", ...options });

rmSync(out, { recursive: true, force: true });
// Always from scratch: the sitemap's dates come from the commits, which a saved build doesn't know of.
run("pnpm", ["build"], { env: { ...process.env, STATIC_EXPORT: "1", TURBO_FORCE: "true" } });

// /components/button.md, which a rewrite takes care of elsewhere.
for (const slug of readdirSync(path.join(out, "md"))) {
  renameSync(path.join(out, "md", slug), path.join(out, "components", `${slug}.md`));
}
rmSync(path.join(out, "md"), { recursive: true });

writeFileSync(
  path.join(out, ".htaccess"),
  `DirectoryIndex index.html
ErrorDocument 404 /404.html
AddDefaultCharset utf-8
AddType text/markdown .md
AddCharset utf-8 .md .txt .json

<IfModule mod_headers.c>
${
  isPublic
    ? `  # Markdown is for reading, not for search results: the page itself belongs there.
  <FilesMatch "\\.md$">
    Header set X-Robots-Tag "noindex"
  </FilesMatch>`
    : `  Header always set X-Robots-Tag "noindex, nofollow"`
}
  # These have a new name whenever they change.
  <If "%{REQUEST_URI} =~ m#^/_next/static/#">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </If>
</IfModule>
`,
);

mkdirSync(path.dirname(zip), { recursive: true });
rmSync(zip, { force: true });
run("zip", ["-qr", zip, ".", "-x", "*.DS_Store"], { cwd: out });
process.stdout.write(
  `\n${siteUrl}, ${isPublic ? "for everyone to find" : "hidden from search engines"}.\n` +
    `Ready to upload: ${path.relative(root, zip)}\n`,
);
