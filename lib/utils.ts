import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tw-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
export function weiToEth(wei: string | number | bigint | null | undefined): string {
  if (wei == null) return "0.000000";
  const weiStr = wei.toString();
  if (!weiStr || weiStr === "null") return "0.000000";
  try {
    const bigWei = BigInt(weiStr); // supports decimal or hex (e.g., 0x...)
    const base = (BigInt(10) ** BigInt(18));
    const whole = bigWei / base;
    const fraction = bigWei % base;
    // Pad fractional part to 18 digits, then take first 6 for display
    const fractionPadded = fraction.toString().padStart(18, "0");
    const fraction6 = fractionPadded.slice(0, 6);
    return `${whole.toString()}.${fraction6}`;
  } catch {
    console.warn(`Invalid wei value: ${weiStr}`);
    return "0.000000";
  }
}

export function truncateHash(hash: string): string {
  return `${hash.slice(0, 10)}...${hash.slice(-8)}`;
}