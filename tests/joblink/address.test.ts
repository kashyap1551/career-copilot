import { describe, expect, it } from "vitest";
import { isPublicAddress } from "@/lib/joblink/address";

// CR-56 B4: which resolved addresses the server may connect to. Expectations worked BY HAND from the ranges in RFC 6890 / IANA special-purpose registries; none taken from the code's output.
// An address is PUBLIC only when it is none of the listed special ranges. Anything that cannot be read as an address is refused.

const refuse4 = [
  ["0.0.0.0", "this network 0/8"], ["0.1.2.3", "this network 0/8"],
  ["10.0.0.1", "private 10/8"], ["10.255.255.255", "private 10/8"],
  ["100.64.0.1", "carrier-grade NAT 100.64/10"], ["100.127.255.255", "carrier-grade NAT 100.64/10"],
  ["127.0.0.1", "loopback 127/8"], ["127.255.255.254", "loopback 127/8"],
  ["169.254.0.1", "link-local 169.254/16"], ["169.254.169.254", "the cloud metadata address"],
  ["172.16.0.1", "private 172.16/12"], ["172.31.255.255", "private 172.16/12"],
  ["192.0.0.1", "IETF protocol 192.0.0/24"], ["192.0.2.1", "documentation 192.0.2/24"], ["192.88.99.1", "6to4 relay anycast 192.88.99/24 (RFC 7526)"],
  ["192.168.0.1", "private 192.168/16"], ["192.168.255.255", "private 192.168/16"],
  ["198.18.0.1", "benchmarking 198.18/15"], ["198.19.255.255", "benchmarking 198.18/15"],
  ["198.51.100.1", "documentation"], ["203.0.113.1", "documentation"],
  ["224.0.0.1", "multicast 224/4"], ["239.255.255.255", "multicast 224/4"],
  ["240.0.0.1", "reserved 240/4"], ["255.255.255.255", "broadcast"],
] as const;
const allow4 = ["8.8.8.8", "1.1.1.1", "93.184.216.34", "100.63.255.255", "100.128.0.1", "172.15.255.255", "172.32.0.1", "169.253.0.1", "192.167.255.255", "198.17.255.255", "198.20.0.1", "223.255.255.255"];

const refuse6 = [
  ["::", "unspecified"], ["::1", "loopback"],
  ["::ffff:127.0.0.1", "IPv4-mapped loopback"], ["::ffff:7f00:1", "IPv4-mapped loopback, hex form"], ["::ffff:10.0.0.1", "IPv4-mapped private"],
  ["::ffff:169.254.169.254", "IPv4-mapped metadata address"], ["::ffff:a9fe:a9fe", "IPv4-mapped metadata address, hex form"],
  ["64:ff9b::7f00:1", "NAT64 of loopback"], ["64:ff9b::a9fe:a9fe", "NAT64 of the metadata address"], ["64:ff9b:1::1", "local-use NAT64"],
  ["100::1", "discard-only 100::/64"], ["2001::1", "Teredo 2001::/32"], ["2001:db8::1", "documentation 2001:db8::/32"],
  ["2002:7f00:1::", "6to4 of loopback"], ["2002:a9fe:a9fe::1", "6to4 of the metadata address"],
  ["fc00::1", "unique local fc00::/7"], ["fd12:3456::1", "unique local fc00::/7"],
  ["fe80::1", "link-local fe80::/10"], ["febf::1", "link-local fe80::/10"], ["fec0::1", "site-local fec0::/10"],
  ["ff02::1", "multicast ff00::/8"], ["ff00::", "multicast ff00::/8"],
  ["fd00:ec2::254", "the AWS IPv6 metadata address (unique local)"],
  ["::127.0.0.1", "IPv4-compatible loopback"], ["0:0:0:0:0:0:0:1", "loopback written long"],
  ["1::", "outside 2000::/3 (not global unicast)"],
] as const;
const allow6 = ["2606:4700:4700::1111", "2001:4860:4860::8888", "2a00:1450:4001:81b::200e", "2002:0808:0808::1", "64:ff9b::0808:0808"];

describe("CR-56 B4: isPublicAddress, IPv4", () => {
  for (const [ip, why] of refuse4) it(`refuses ${ip} (${why})`, () => expect(isPublicAddress(ip)).toBe(false));
  for (const ip of allow4) it(`allows ${ip}`, () => expect(isPublicAddress(ip)).toBe(true));
});

describe("CR-56 B4: isPublicAddress, IPv6", () => {
  for (const [ip, why] of refuse6) it(`refuses ${ip} (${why})`, () => expect(isPublicAddress(ip)).toBe(false));
  // 2002:0808:0808::1 is 6to4 of 8.8.8.8 and 64:ff9b::0808:0808 is NAT64 of 8.8.8.8: the embedded address is public, so these follow it.
  for (const ip of allow6) it(`allows ${ip}`, () => expect(isPublicAddress(ip)).toBe(true));
});

describe("CR-56 B4: anything that is not an address is refused", () => {
  for (const bad of ["", "localhost", "example.com", "1.2.3", "1.2.3.4.5", "256.1.1.1", "01.2.3.4", "1.2.3.4/8", "::g", ":::", "1:2:3:4:5:6:7:8:9", "2130706433", "0x7f.0.0.1", "[::1]", " 8.8.8.8"]) {
    it(`refuses ${JSON.stringify(bad)}`, () => expect(isPublicAddress(bad)).toBe(false));
  }
});
