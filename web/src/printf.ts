// Calls ft_printf, compiled to WebAssembly, with arguments laid out by hand.
// On wasm32 a variadic call passes a pointer to a buffer of 4-byte slots, so
// JS can build the "..." part itself: int, unsigned, char and pointers are all
// one 4-byte slot.

export type Conv = "c" | "s" | "p" | "d" | "i" | "u" | "x" | "X";
export const CONVS = "cspdiuxX%";
export type Arg = { conv: Conv; value: string };
export type Part = { text: string } | { conv: Conv | "%" };

export function parse(fmt: string): Part[] {
  const parts: Part[] = [];
  let text = "";
  for (let i = 0; i < fmt.length; i++) {
    if (fmt[i] === "%" && i + 1 < fmt.length && CONVS.includes(fmt[i + 1])) {
      if (text) parts.push({ text }), (text = "");
      parts.push({ conv: fmt[++i] as Conv | "%" });
    } else text += fmt[i];
  }
  if (text) parts.push({ text });
  return parts;
}

/** Decimal or 0x hex, optionally negative, wrapped to 32 bits like a C cast. */
export function u32(v: string): number {
  const t = v.trim(), body = t.replace(/^[-+]/, "");
  if (!/^(0x[0-9a-f]+|\d+)$/i.test(body)) return 0;
  const n = BigInt(body);
  return Number(BigInt.asUintN(32, t.startsWith("-") ? -n : n));
}
const i32 = (v: string) => u32(v) | 0;

/** Reference output: what printf does on macOS for these conversions. */
export function reference(fmt: string, args: Arg[]): string {
  let k = 0;
  return parse(fmt).map((p) => {
    if ("text" in p) return p.text;
    if (p.conv === "%") return "%";
    const v = args[k++]?.value ?? "";
    switch (p.conv) {
      case "c": return String.fromCharCode((v.codePointAt(0) ?? 0) & 0xff);
      case "s": return v === "NULL" ? "(null)" : v;
      case "p": return "0x" + u32(v).toString(16);
      case "d": case "i": return String(i32(v));
      case "u": return String(u32(v));
      case "x": return u32(v).toString(16);
      case "X": return u32(v).toString(16).toUpperCase();
    }
  }).join("");
}

export type Lib = { memory: WebAssembly.Memory; malloc(n: number): number; free(p: number): void; ft_printf(fmt: number, va: number): number; live_allocations(): number };

export function load(mod: WebAssembly.Module) {
  let out: number[] = [];
  const inst = new WebAssembly.Instance(mod, {
    env: { js_write(_fd: number, p: number, n: number) { out.push(...new Uint8Array(lib.memory.buffer, p, n)); return n; } },
  });
  const lib = inst.exports as unknown as Lib;
  const latin1 = (s: string) => Uint8Array.from(s, (ch) => ch.charCodeAt(0) & 0xff);
  const cstr = (s: string) => { const b = latin1(s); const p = lib.malloc(b.length + 1); const m = new Uint8Array(lib.memory.buffer); m.set(b, p); m[p + b.length] = 0; return p; };

  /** ft_printf(fmt, args...) in C; returns the bytes it wrote and its return value. */
  function run(fmt: string, args: Arg[]) {
    const owned: number[] = [];
    const f = cstr(fmt); owned.push(f);
    const va = lib.malloc(Math.max(4, 4 * args.length)); owned.push(va);
    const dv = new DataView(lib.memory.buffer);
    args.forEach((a, i) => {
      let slot = 0;
      if (a.conv === "c") slot = (a.value.codePointAt(0) ?? 0) & 0xff;
      else if (a.conv === "s") { if (a.value !== "NULL") { slot = cstr(a.value); owned.push(slot); } }
      else slot = u32(a.value);
      dv.setUint32(va + 4 * i, slot, true);
    });
    out = [];
    const ret = lib.ft_printf(f, va);
    for (const p of owned) lib.free(p);
    return { bytes: Uint8Array.from(out), ret, live: lib.live_allocations() };
  }
  return { run, lib };
}
