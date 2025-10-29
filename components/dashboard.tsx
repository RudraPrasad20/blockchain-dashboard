"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableCaption,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { getLatestBlockTxs } from "@/lib/api";
import { weiToEth, truncateHash } from "@/lib/utils";

export default function DashboardPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["recentBlockTxs"],
    queryFn: () => getLatestBlockTxs(10),
    // Removed auto-refetch; now manual only
  });

  const txs = data || [];
  const [copiedKeys, setCopiedKeys] = useState<Set<string>>(new Set());

  const handleCopy = async (key: string) => {
    await navigator.clipboard.writeText(key);
    setCopiedKeys((prev) => new Set([...prev, key]));
    setTimeout(
      () =>
        setCopiedKeys((prev) => {
          const newSet = new Set(prev);
          newSet.delete(key);
          return newSet;
        }),
      2000
    );
  };

  const getCopyTooltip = (key: string) =>
    copiedKeys.has(key) ? "Copied!" : "Click to copy";

  if (error)
    return (
      <div className="p-4 text-red-500">
        Error: {error.message}{" "}
        <button onClick={() => refetch()} className="ml-2 underline">
          Retry
        </button>
      </div>
    );
  if (isLoading) {
    return (
      <div className="container mx-auto p-4">
        <div className="space-y-4">
          {[...Array(10)].map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto ">
      <div className="flex items-center justify-end mb-4">
        <Button
          variant="outline"
          onClick={() => refetch()}
          disabled={isLoading}
        >
          <RefreshCw
            className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`}
          />
          {isLoading ? "Refreshing..." : "Refresh"}
        </Button>
      </div>
      <div className="overflow-x-auto">
        <Table>
            <TableCaption>Mainnet Transactions</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className=" font-bold">Transaction Hash</TableHead>
              <TableHead className=" font-bold">Status</TableHead>
              <TableHead className=" font-bold">Amount (ETH)</TableHead>
              <TableHead className=" font-bold">From</TableHead>
              <TableHead className=" font-bold">To</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {txs.map((tx) => (
              <TableRow key={tx.hash}>
                <TableCell className="max-w-[150px]">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span
                        className=" text-sm cursor-pointer underline underline-offset-2 hover:text-blue-400 break-all"
                        onClick={() => handleCopy(tx.hash)}
                      >
                        {truncateHash(tx.hash)}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent className="bg-gray-800 text-white border border-gray-700 dark:bg-gray-800 dark:text-white p-2 rounded-md shadow-lg">
                      {getCopyTooltip(tx.hash)}
                    </TooltipContent>
                  </Tooltip>
                </TableCell>
                <TableCell>
                  <Badge variant="default">Success</Badge>
                </TableCell>
                <TableCell>
                  {weiToEth(tx.value)} ETH
                </TableCell>
                <TableCell className="max-w-[150px]">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span
                        className=" text-sm cursor-pointer underline underline-offset-2 hover:text-blue-600 break-all"
                        onClick={() => handleCopy(tx.from)}
                      >
                        {truncateHash(tx.from)}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent className="bg-gray-800 text-white border border-gray-700 dark:bg-gray-800 dark:text-white p-2 rounded-md shadow-lg">
                      {getCopyTooltip(tx.from)}
                    </TooltipContent>
                  </Tooltip>
                </TableCell>
                <TableCell className="max-w-[150px]">
                  {tx.to ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span
                          className=" text-sm cursor-pointer underline underline-offset-2 hover:text-blue-600 break-all"
                          onClick={() => handleCopy(tx.to!)}
                        >
                          {truncateHash(tx.to)}
                        </span>
                      </TooltipTrigger>
                      <TooltipContent className="bg-gray-800 text-white border border-gray-700 dark:bg-gray-800 dark:text-white p-2 rounded-md shadow-lg">
                        {getCopyTooltip(tx.to)}
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <span className="italic text-muted-foreground">
                      Contract Creation
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
