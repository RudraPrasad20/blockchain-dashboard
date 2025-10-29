"use client";
import DashboardPage from "@/components/dashboard";
import { ModeToggle } from "@/components/modeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
/*
Setup for developers:
1) Copy .env.example to .env.local and fill:
   NEXT_PUBLIC_ALCHEMY_API_URL_ETH_MAINNET=https://eth-mainnet.g.alchemy.com/v2/<YOUR_KEY>
   ALCHEMY_API_KEY=<YOUR_ALCHEMY_API_KEY_FOR_DATA_AND_PRICES>
2) npm run dev, then open http://localhost:3000
*/
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useMemo, useState } from "react";
type Position = {
  symbol: string;
  name?: string;
  balance: string | number;
  priceUsd?: number;
  valueUsd?: number;
  network: string;
  logo?: string;
};
type TokensResponse = {
  totalValue: number;
  positions: Position[];
};
function usd(n: number) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: "USD",
    }).format(n);
  } catch {
    return n.toFixed(2);
  }
}
export default function Page() {
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<TokensResponse | null>(null);
  const total = data?.totalValue ?? 0;
  const tokenCount = data?.positions?.length ?? 0;
  async function load() {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const r = await fetch("/api/tokens", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address }),
      });
      if (!r.ok) throw new Error(await r.text());
      setData(await r.json());
    } catch (e) {
      console.log(e);
      setError("Something went wrong");
    } finally {
      setLoading(false);
    }
  }
  const topSymbols = useMemo(() => {
    return (data?.positions ?? [])
      .slice(0, 3)
      .map((p: Position) => p.symbol)
      .join(" · ");
  }, [data]);
  return (
    <div className="min-h-screen bg-gradient-to-blue ">
      <div className="max-w-6xl mx-auto p-6">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
Eth Dashboard
            </h1>
            <p className="text-sm">
              All token balances on Ethereum Mainnet.
            </p>
          </div>
          <div className="self-end md:self-auto md:ml-auto">
            <ModeToggle />
          </div>
        </header>
        <section className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <div className="md:col-span-2">
            <Label className="text-xs font-medium">Wallet address</Label>
            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="0x..."
              className="w-full mt-1 border px-3 py-2 focus:outline-none "
            />
          </div>
          <div className="flex gap-2">
            <Button
              onClick={load}
              disabled={loading || !address}
              className="w-full cursor-pointer px-4 py-2 disabled:opacity-50"
            >
              {loading ? "Loading…" : "Get Details"}
            </Button>
          </div>
        </section>
        {error && (
          <div className="mt-4 rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
            {String(error)}
          </div>
        )}
        {data && (
          <section className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl ">
              <div className="text-xs">Total value (USD)</div>
              <div className="text-2xl font-semibold">{usd(total)}</div>
            </div>
            <div className="rounded-2xl">
              <div className="text-xs">Tokens discovered</div>
              <div className="text-2xl font-semibold">{tokenCount}</div>
            </div>
            <div className="rounded-2xl">
              <div className="text-xs">Top symbols</div>
              <div className="text-2xl font-semibold truncate">
                {topSymbols || "—"}
              </div>
            </div>
          </section>
        )}

        {data?.positions?.length ? (
          <section className="mt-6 rounded-2xl p-5 shadow overflow-x-auto">
            <Table className="min-w-full text-sm">
              <TableCaption>Shown Balances are Mainnet Balances</TableCaption>
              <TableHeader>
                <TableRow className="text-left text-gray-500">
                  <TableHead className="py-2">Token</TableHead>
                  <TableHead className="py-2">Network</TableHead>
                  <TableHead className="py-2 text-right">Balance</TableHead>
                  <TableHead className="py-2 text-right">Price (USD)</TableHead>
                  <TableHead className="py-2 text-right">Value (USD)</TableHead>
                  <TableHead className="py-2 text-right">Weight</TableHead>
              </TableRow>
              </TableHeader>
              <TableBody>
                {data.positions.map((p: Position, idx: number) => {
                  const value = p.valueUsd ?? 0;
                  const balanceDisplay =
                    typeof p.balance === "string"
                      ? Number(p.balance) > 0 && Number(p.balance) < 0.000001
                        ? Number(p.balance).toExponential(3)
                        : Number(p.balance).toLocaleString()
                      : String(p.balance);
                  const weight = data.totalValue
                    ? (100 * value) / data.totalValue
                    : 0;
                  return (
                    <TableRow key={idx} className="border-t">
                      <TableCell className="py-2 flex items-center gap-2">
                        {p.logo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.logo}
                            className="w-5 h-5 rounded-full"
                            alt=""
                          />
                        ) : (
                          <div className="w-5 h-5 rounded-full" />
                        )}
                        <TableCell className="font-medium">{p.symbol}</TableCell>
                        <TableCell className="text-xs">
                          {p.name || ""}
                        </TableCell>
                      </TableCell>
                      <TableCell className="py-2">{p.network}</TableCell>
                      <TableCell className="py-2 text-right">{balanceDisplay}</TableCell>
                      <TableCell className="py-2 text-right">
                        {p.priceUsd != null ? usd(p.priceUsd) : "—"}
                      </TableCell>
                      <TableCell className="py-2 text-right">
                        {p.valueUsd != null ? usd(p.valueUsd) : "—"}
                      </TableCell>
                      <TableCell className="py-2 text-right">{weight.toFixed(1)}%</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </section>
        ) : null}
        {!data && (
          <section className="mt-8 rounded-2xl border-2 shadow-xl p-6 text-sm">
          <DashboardPage/>
          </section>
        )}
      </div>
    </div>
  );
}
