// The playground: a format string and its arguments go to ft_printf (the C,
// in WebAssembly); the page shows what it wrote next to a reference printf.
import { load, parse, reference, type Arg, type Conv } from "./printf";
import { WASM_BASE64 } from "./wasm.gen";

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
const mod = new WebAssembly.Module(Uint8Array.from(atob(WASM_BASE64), (c) => c.charCodeAt(0)));
const { run } = load(mod);

const EXAMPLES: { label: string; fmt: string; args: string[] }[] = [
  { label: "everything", fmt: "%c|%s|%p|%d|%i|%u|%x|%X|%%", args: ["Z", "str", "0x1000", "-42", "7", "3000000000", "255", "255"] },
  { label: "hello", fmt: "Hello, %s! You are %d.\\n", args: ["world", "30"] },
  { label: "limits", fmt: "%d %d %u", args: ["2147483647", "-2147483648", "4294967295"] },
  { label: "hex", fmt: "%x %X %p", args: ["3735928559", "3735928559", "0xdeadbeef"] },
  { label: "NULL string", fmt: "[%s]", args: ["NULL"] },
  { label: "negative %u", fmt: "%u %x", args: ["-1", "-42"] },
  { label: "many", fmt: "%d %d %d %d %d %d", args: ["1", "2", "3", "4", "5", "6"] },
];
const HINT: Record<Conv, string> = { c: "a character", s: "text, or NULL", p: "an address, like 0x1000", d: "an int", i: "an int", u: "an unsigned int", x: "an unsigned int", X: "an unsigned int" };

const fmtIn = $<HTMLInputElement>("#fmt"), argsEl = $("#args"), result = $("#result");
let values: string[] = [];

/** "\n" and "\t" typed in the field mean the escape, like in C source. */
const unescape = (s: string) => s.replace(/\\(n|t|\\)/g, (_, c) => (c === "n" ? "\n" : c === "t" ? "\t" : "\\"));
const convs = () => parse(unescape(fmtIn.value)).flatMap((p) => ("conv" in p && p.conv !== "%" ? [p.conv] : []));

function renderArgs() {
  const cs = convs();
  argsEl.replaceChildren(...cs.map((c, i) => {
    const label = document.createElement("label");
    const k = document.createElement("span"); k.textContent = `%${c} · arg ${i + 1}`;
    const input = document.createElement("input");
    input.value = values[i] ?? ""; input.placeholder = HINT[c]; input.autocomplete = "off"; input.spellcheck = false;
    input.setAttribute("autocapitalize", "off");
    input.addEventListener("input", () => { values[i] = input.value; update(); });
    label.append(k, input);
    return label;
  }));
}

const show = (s: string) => s.replace(/\n/g, "⏎\n").replace(/\t/g, "⇥");
function row(k: string, v: string, cls = "v") {
  const d = document.createElement("div"); d.className = "row";
  const a = document.createElement("span"); a.className = "k"; a.textContent = k;
  const b = document.createElement("span"); b.className = cls; b.textContent = v;
  d.append(a, b); return d;
}

function update() {
  const fmt = unescape(fmtIn.value), cs = convs();
  const args: Arg[] = cs.map((conv, i) => ({ conv, value: values[i] ?? "" }));
  const c = run(fmt, args);
  const got = Array.from(c.bytes, (b) => String.fromCharCode(b)).join("");
  const want = reference(fmt, args);
  const same = got === want && c.ret === want.length;
  const verdict = document.createElement("p");
  verdict.className = same ? "ok" : "bad";
  verdict.dataset.match = String(same);
  verdict.textContent = same ? "✓ same as printf" : "✗ differs from printf";
  const hex = document.createElement("div"); hex.className = "hex";
  for (const b of c.bytes) {
    const cell = document.createElement("span"); cell.className = "byte" + (b < 32 ? " ctl" : "");
    const top = document.createElement("b"); top.textContent = b === 10 ? "⏎" : b === 9 ? "⇥" : b < 32 || b > 126 ? "·" : String.fromCharCode(b);
    const bot = document.createElement("i"); bot.textContent = b.toString(16).padStart(2, "0");
    cell.append(top, bot); hex.append(cell);
  }
  const bytesHead = document.createElement("h4"); bytesHead.textContent = `bytes written (${c.bytes.length})`;
  const heap = document.createElement("p"); heap.className = "heap"; heap.dataset.live = String(c.live);
  heap.textContent = c.live ? `heap: ${c.live} block(s) still allocated` : "heap: every allocation freed";
  result.replaceChildren(verdict, row("ft_printf (C)", show(got), "v out"), row("returned", String(c.ret)),
    row("printf (reference)", show(want)), row("expected return", String(want.length)), bytesHead, hex, heap);
  history.replaceState(null, "", "#" + new URLSearchParams({ f: fmtIn.value, a: JSON.stringify(values.slice(0, cs.length)) }));
}

function pick(fmt: string, args: string[]) { fmtIn.value = fmt; values = [...args]; renderArgs(); update(); }

const ex = $("#examples");
ex.replaceChildren(...EXAMPLES.map((e) => {
  const b = document.createElement("button"); b.textContent = e.label; b.type = "button";
  b.addEventListener("click", () => pick(e.fmt, e.args)); return b;
}));
fmtIn.addEventListener("input", () => { renderArgs(); update(); });
$("[data-share]").addEventListener("click", async () => {
  const b = $("[data-share]");
  try { await navigator.clipboard.writeText(location.href); b.textContent = "Link copied"; } catch { b.textContent = "Link in address bar"; }
  setTimeout(() => { b.textContent = "Share"; }, 2000);
});

const h = new URLSearchParams(location.hash.slice(1));
let start = EXAMPLES[0].args;
try { if (h.get("a")) start = JSON.parse(h.get("a")!); } catch { /* keep the example */ }
pick(h.get("f") ?? EXAMPLES[0].fmt, start);
(globalThis as { ftprintf?: unknown }).ftprintf = { run, reference, parse, EXAMPLES };
document.body.dataset.ready = "true";
