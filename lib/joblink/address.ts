// CR-56 B4: which addresses our server may connect to. Pure: no network, no DNS. An address is public only when it is none of the special-purpose ranges below; anything that cannot be read as an
// address (a name, a short form, a number, brackets, a prefix length) is refused. IPv4 written in odd forms never gets here as an address: the link check refuses every address written into a link.

const v4 = (s: string): number[] | null => {
  const parts = s.split(".");
  if (parts.length !== 4) return null;
  const out: number[] = [];
  for (const p of parts) {
    if (!/^(0|[1-9][0-9]{0,2})$/.test(p)) return null; // no leading zeros (octal look-alikes), no signs, no hex
    const n = Number(p);
    if (n > 255) return null;
    out.push(n);
  }
  return out;
};

const inRange4 = (a: number[], base: number[], bits: number): boolean => {
  const x = ((a[0] << 24) | (a[1] << 16) | (a[2] << 8) | a[3]) >>> 0;
  const y = ((base[0] << 24) | (base[1] << 16) | (base[2] << 8) | base[3]) >>> 0;
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (x & mask) === (y & mask);
};

// [base, prefix length] of every special-purpose IPv4 range that is not public (IANA registry, RFC 6890 and later).
const BLOCKED4: [number[], number][] = [
  [[0, 0, 0, 0], 8],
  [[10, 0, 0, 0], 8],
  [[100, 64, 0, 0], 10],
  [[127, 0, 0, 0], 8],
  [[169, 254, 0, 0], 16],
  [[172, 16, 0, 0], 12],
  [[192, 0, 0, 0], 24],
  [[192, 0, 2, 0], 24],
  [[192, 88, 99, 0], 24],
  [[192, 168, 0, 0], 16],
  [[198, 18, 0, 0], 15],
  [[198, 51, 100, 0], 24],
  [[203, 0, 113, 0], 24],
  [[224, 0, 0, 0], 4],
  [[240, 0, 0, 0], 4],
];

const publicV4 = (a: number[]): boolean => !BLOCKED4.some(([base, bits]) => inRange4(a, base, bits));

// IPv6 to eight 16-bit groups, or null. Accepts "::" compression and a dotted IPv4 tail.
function groups6(s: string): number[] | null {
  if (!/^[0-9a-fA-F:.]+$/.test(s) || !s.includes(":")) return null;
  let text = s;
  const tail = text.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (tail) {
    const a = v4(tail[1]);
    if (!a) return null;
    text = text.slice(0, -tail[1].length) + ((a[0] << 8) | a[1]).toString(16) + ":" + ((a[2] << 8) | a[3]).toString(16);
  }
  if (text.includes(".")) return null;
  const halves = text.split("::");
  if (halves.length > 2) return null;
  const side = (h: string): string[] | null => (h === "" ? [] : /^[0-9a-fA-F]{1,4}(:[0-9a-fA-F]{1,4})*$/.test(h) ? h.split(":") : null);
  const head = side(halves[0]);
  const rest = halves.length === 2 ? side(halves[1]) : [];
  if (!head || !rest) return null;
  let all: string[];
  if (halves.length === 2) {
    const fill = 8 - head.length - rest.length;
    if (fill < 1) return null; // "::" must stand for at least one group
    all = [...head, ...Array<string>(fill).fill("0"), ...rest];
  } else {
    all = head;
  }
  if (all.length !== 8) return null;
  return all.map((g) => parseInt(g, 16));
}

const embedded = (hi: number, lo: number): number[] => [hi >> 8, hi & 255, lo >> 8, lo & 255];

function publicV6(g: number[]): boolean {
  const zeros = (from: number, to: number) => g.slice(from, to).every((x) => x === 0);
  if (zeros(0, 8)) return false; // ::
  if (zeros(0, 7) && g[7] === 1) return false; // ::1
  if (zeros(0, 5) && g[5] === 0xffff) return publicV4(embedded(g[6], g[7])); // ::ffff:a.b.c.d (IPv4-mapped): follows the IPv4 address
  if (zeros(0, 6)) return false; // ::a.b.c.d (IPv4-compatible, deprecated)
  if (g[0] === 0x64 && g[1] === 0xff9b && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0) return publicV4(embedded(g[6], g[7])); // 64:ff9b::/96 NAT64: follows the IPv4 address
  if (g[0] === 0x64 && g[1] === 0xff9b && g[2] === 1) return false; // 64:ff9b:1::/48 local-use NAT64
  if ((g[0] & 0xe000) !== 0x2000) return false; // only global unicast 2000::/3 may be public: this drops 100::/64, fc00::/7, fe80::/10, fec0::/10, ff00::/8 and everything else
  if (g[0] === 0x2001 && g[1] === 0) return false; // 2001::/32 Teredo
  if (g[0] === 0x2001 && g[1] === 0x0db8) return false; // 2001:db8::/32 documentation
  if (g[0] === 0x2002) return publicV4(embedded(g[1], g[2])); // 2002::/16 6to4: follows the embedded IPv4 address
  return true;
}

export function isPublicAddress(ip: string): boolean {
  if (typeof ip !== "string") return false;
  const a = v4(ip);
  if (a) return publicV4(a);
  const g = groups6(ip);
  return g ? publicV6(g) : false;
}
