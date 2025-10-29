import { NextRequest, NextResponse } from "next/server";

type TokenPrice = { currency: string; value: string };
type TokenMetadata = {
  decimals?: number | string | null;
  symbol?: string | null;
  name?: string | null;
  logo?: string | null;
};
type TokenItem = {
  network?: string;
  tokenAddress?: string | null;
  tokenBalance?: string | number | bigint | null;
  tokenPrices?: TokenPrice[];
  tokenMetadata?: TokenMetadata;
};
type TokensResponse = {
  data?: {
    tokens?: TokenItem[];
    pageKey?: string;
  };
};

const DATA_BASE = "https://api.g.alchemy.com/data/v1";

function formatUnits(atomicValue: string | bigint, decimals: number): string {
  const valueStr = typeof atomicValue === "bigint" ? atomicValue.toString() : String(atomicValue);
  const negative = valueStr.startsWith("-");
  const digits = negative ? valueStr.slice(1) : valueStr;
  if (decimals <= 0) return (negative ? "-" : "") + (digits || "0");
  const padded = digits.padStart(decimals + 1, "0");
  const intPart = padded.slice(0, -decimals) || "0";
  let fracPart = padded.slice(-decimals);
  fracPart = fracPart.replace(/0+$/, "");
  const result = fracPart.length ? `${intPart}.${fracPart}` : intPart;
  return negative ? `-${result}` : result;
}

// decimal string to Number for display/sorting (safe enough for UI)
function toNumber(dec: string): number {
  // Limit to ~15 significant digits to avoid FP weirdness in UI
  const trimmed = dec.length > 24 ? dec.slice(0, 24) : dec;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : 0;
}
function pickUsdPrice(tokenPrices?: { currency: string; value: string }[]) {
  const p = tokenPrices?.find((x) => x.currency?.toLowerCase() === "usd");
  if (!p) return null;
  const num = Number(p.value);
  return Number.isFinite(num) ? num : null;
}
export async function POST(req: NextRequest) {
  try {
    const { address } = await req.json();
    
    if (typeof address !== "string") {
      return NextResponse.json({ error: "Invalid or missing address" }, { status: 400 });
    }
    const apiKey = process.env.ALCHEMY_API_KEY;
    const rpcUrl = process.env.NEXT_PUBLIC_ALCHEMY_API_URL_ETH_MAINNET;
    if (!apiKey) {
      return NextResponse.json({ error: "Missing ALCHEMY_API_KEY" }, { status: 500 });
    }
    if (!rpcUrl) {
      return NextResponse.json({ error: "Missing NEXT_PUBLIC_ALCHEMY_API_URL_ETH_MAINNET" }, { status: 500 });
    }

    const url = `${DATA_BASE}/${apiKey}/assets/tokens/by-address`;
    const baseBody: {
      addresses: { address: string; networks: string[] }[];
      withMetadata: boolean;
      withPrices: boolean;
      includeNativeTokens: boolean;
      includeErc20Tokens: boolean;
      pageKey?: string;
    } = {
      addresses: [{ address, networks: ["eth-mainnet"] }],
      withMetadata: true,
      withPrices: true,
      includeNativeTokens: true,
      includeErc20Tokens: true,
    };
    const tokens: TokenItem[] = [];
    let pageKey: string | undefined = undefined;
    do {
      const body: typeof baseBody = pageKey ? { ...baseBody, pageKey } : baseBody;
      const r: Response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
      });
      if (!r.ok) {
        const text = await r.text();
        return NextResponse.json({ error: "Alchemy Data error", detail: text }, { status: 502 });
      }
      const j: TokensResponse = (await r.json()) as TokensResponse;
      const pageTokens = (j?.data?.tokens ?? []) as TokenItem[];
      tokens.push(...pageTokens);
      pageKey = j?.data?.pageKey || undefined;
    } while (pageKey);
    const positions = tokens
      .map((t: TokenItem) => {
        const meta: TokenMetadata = t.tokenMetadata ?? {};
        const decimals =
          typeof meta.decimals === "number" && meta.decimals !== null
            ? meta.decimals
            : meta.decimals !== null && Number.isFinite(Number(meta.decimals))
            ? Number(meta.decimals)
            : 18;
        const rawBalance = String(t.tokenBalance ?? "0");
        // Support both hex (0x...) and base-10 string balances from upstream
        let atomicValue: bigint;
        try {
          atomicValue = rawBalance.startsWith("0x")
            ? BigInt(rawBalance)
            : BigInt(rawBalance);
        } catch {
          atomicValue = BigInt(0);
        }
        const balanceStr = formatUnits(atomicValue, decimals);
        const balanceNum = toNumber(balanceStr);
        const priceUsd = pickUsdPrice(t.tokenPrices) ?? null;
        const valueUsd = priceUsd != null ? balanceNum * priceUsd : null;
        return {
          network: t.network || "eth-mainnet",
          contractAddress: t.tokenAddress ?? null, // null = native ETH
          symbol: meta.symbol ?? (t.tokenAddress ? "TOKEN" : "ETH"),
          name: meta.name ?? null,
          logo: meta.logo ?? null,
          decimals,
          balance: balanceStr, // human-readable string, exact
          priceUsd,
          valueUsd,
        };
      })
      // keep dust if you want; here we hide zeros
      .filter((p) => toNumber(p.balance) > 0)
      .sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0));
    const totalValue = positions.reduce((acc, p) => acc + (p.valueUsd ?? 0), 0);
    return NextResponse.json(
      {
        address,
        network: "eth-mainnet",
        positions,
        totalValue,
        endpoints: {
          rpcProxy: "/api/rpc",
          rpcUpstreamTemplate: "https://eth-mainnet.g.alchemy.com/v2/<KEY>",
          tokensByWallet: "POST https://api.g.alchemy.com/data/v1/:apiKey/assets/tokens/by-address",
        },
        computedAt: new Date().toISOString(),
      },
      { headers: { "cache-control": "no-store" } }
    );
  } catch (e) {
    const message = (e as Error)?.message ?? "Unexpected error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}