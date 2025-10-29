export interface BlockTx {
  hash: string;
  from: string;
  to: string | null;
  value: string; // Wei hex
  blockNumber: string; // Hex
  gas: string;
  gasPrice: string;
  input: string;
}

export interface Tx {
  hash: string;
  from: string;
  to?: string | null;
  value: string;
  gas: string;
  gasPrice: string;
  input?: string;
}
