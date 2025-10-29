import { BlockTx, Tx } from '../types/types';

const ALCHEMY_URL = process.env.NEXT_PUBLIC_ALCHEMY_API_URL_ETH_MAINNET!;

async function rpcCall(method: string, params: unknown[]) {
  const res = await fetch(ALCHEMY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method,
      params,
    }),
  });
  if (!res.ok) throw new Error(`RPC Error: ${res.status}`);
  const { result } = await res.json();
  if (!result) throw new Error(`No result for ${method}`);
  return result;
}

export async function getLatestBlockTxs(limit = 10): Promise<BlockTx[]> {
  const block = await rpcCall('eth_getBlockByNumber', ['latest', true]);
  if (!block || !block.transactions) return [];
  const recentTxs = block.transactions.slice(-limit).reverse();
  return (recentTxs as Tx[]).map(tx => ({
    hash: tx.hash,
    from: tx.from,
    to: tx.to || null,
    value: tx.value,
    blockNumber: block.number!,
    gas: tx.gas,
    gasPrice: tx.gasPrice,
    input: tx.input || '',
  }));
}