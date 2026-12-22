import { expect, test } from "@playwright/test";

// The playground runs variadic-printf compiled to WebAssembly. Every example and a
// spread of single conversions must print what printf prints, return the same
// length, and free all memory. WebAssembly's va_list is a plain pointer, so this
// also catches va_list misuse that x86_64 hides.

type Arg = { conv: string; value: string };
type FP = { run(f: string, a: Arg[]): { bytes: Uint8Array; ret: number; live: number }; reference(f: string, a: Arg[]): string; EXAMPLES: { label: string; fmt: string; args: string[] }[]; parse(f: string): ({ text: string } | { conv: string })[] };

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/fonts\.(googleapis|gstatic)/.test(m.text())) errors.push(m.text()); });
  (page as unknown as { errors: string[] }).errors = errors;
  await page.goto("demo/");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true");
});
test.afterEach(async ({ page }) => { expect((page as unknown as { errors: string[] }).errors).toEqual([]); });

test("every example and conversion matches printf and frees its memory", async ({ page }) => {
  const bad = await page.evaluate(() => {
    const fp = (globalThis as unknown as { ftprintf: FP }).ftprintf;
    const cases: [string, string[]][] = fp.EXAMPLES.map((e) => [e.fmt.replace(/\\n/g, "\n"), e.args]);
    for (const [c, vals] of Object.entries({ c: ["a", "~", " "], s: ["", "hello", "NULL"], p: ["0", "0x1", "4294967295"], d: ["0", "-1", "2147483647", "-2147483648"], i: ["42", "-42"], u: ["0", "4294967295", "-1"], x: ["0", "255", "3735928559"], X: ["255", "-1"] }))
      for (const v of vals) cases.push([`[%${c}]`, [v]], [`%${c} and %${c}`, [v, vals[0]]]);
    const out: string[] = [];
    for (const [fmt, vals] of cases) {
      const convs = fp.parse(fmt).flatMap((p) => ("conv" in p && p.conv !== "%" ? [p.conv] : []));
      const args = convs.map((conv, i) => ({ conv, value: vals[i] ?? "" }));
      const r = fp.run(fmt, args), got = Array.from(r.bytes, (b) => String.fromCharCode(b)).join(""), want = fp.reference(fmt, args);
      if (got !== want || r.ret !== want.length || r.live) out.push(`${JSON.stringify(fmt)} ${JSON.stringify(vals)}: got ${JSON.stringify(got)} (${r.ret}, ${r.live} live), want ${JSON.stringify(want)}`);
    }
    return out;
  });
  expect(bad).toEqual([]);
});

test("typing a format adds one input per conversion and updates the result @mobile", async ({ page }) => {
  await page.fill("#fmt", "%s is %d");
  await expect(page.locator("#args input")).toHaveCount(2);
  await page.locator("#args input").nth(0).fill("answer");
  await page.locator("#args input").nth(1).fill("42");
  await expect(page.locator(".out")).toHaveText("answer is 42");
  await expect(page.locator("[data-match]")).toHaveAttribute("data-match", "true");
  await expect(page.locator(".heap")).toHaveAttribute("data-live", "0");
});

test("a share link restores the format and arguments", async ({ page }) => {
  await page.getByRole("button", { name: "hex" }).click();
  const url = page.url();
  await page.goto("about:blank");
  await page.goto(url);
  await expect(page.locator("#fmt")).toHaveValue("%x %X %p");
  await expect(page.locator("#args input").first()).toHaveValue("3735928559");
});

test("serves its version @mobile", async ({ page, request }) => {
  const v = await (await request.get("demo/version.json")).json();
  if (process.env.EXPECT_SHA) expect(v.sha).toBe(process.env.EXPECT_SHA);
  await expect(page.locator("[data-version]")).toHaveText(v.version);
});
