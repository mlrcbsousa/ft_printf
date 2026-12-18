// Per-repo settings. Everything else in website/ is the shared docs template
// (templates/docs-fumadocs in the pipeline repo); keep repo-specific values here.
export const site = {
  name: "ft_printf",
  repo: "mlrcbsousa/ft_printf",
  branch: "master",
  // label shown as ~/<path> in the header, lowercase like the design system
  path: "ft_printf",
  description: "printf written from scratch in C: variadic arguments, a table of conversion functions, and number formatting, tested byte for byte against the C library and playable in the browser through WebAssembly.",
  // GitHub Pages project path; overridden by DOCS_BASE_PATH (empty for a custom domain)
  basePath: process.env.DOCS_BASE_PATH ?? "/ft_printf",
  // the browser demo lives at <basePath>/demo/ (web/dist copied in by scripts/sync.mjs)
  demo: true,
  portfolio: "https://manuel.software/projects/ft_printf",
  // public URL of the site (for absolute link-preview URLs); no trailing slash
  url: process.env.SITE_URL ?? "https://mlrcbsousa.github.io/ft_printf",
  // 1200×630 link-preview card, rendered by web/scripts/og.mjs into docs/assets/
  ogImage: "assets/og.jpg",
  ogAlt: "ft_printf: a format string and its output, compiled to WebAssembly",
};
