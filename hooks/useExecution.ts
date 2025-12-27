import { useWallet } from '@solana/wallet-adapter-react';
import { VersionedTransaction } from '@solana/web3.js';
import { useMutation } from '@tanstack/react-query';
import { getOrder, executeOrder } from '@/lib/api/jupiter';

export function useExecution() {
  const { publicKey, signTransaction } = useWallet();

  return useMutation({
    mutationFn: async ({
      inputMint,
      outputMint,
      amount,
    }: {
      inputMint: string;
      outputMint: string;
      amount: string;
    }) => {
      if (!publicKey || !signTransaction) {
        throw new Error('Wallet not connected');
      }

      // 1. Get order from Jupiter
      const orderResponse = await getOrder(
        inputMint,
        outputMint,
        amount,
        publicKey.toString()
      );

      // 2. Deserialize and sign transaction
      // Convert base64 to Uint8Array
      const transactionBytes = Uint8Array.from(
        atob(orderResponse.transaction)
          .split('')
          .map((c) => c.charCodeAt(0))
      );
      
      const transaction = VersionedTransaction.deserialize(transactionBytes);

      const signedTx = await signTransaction(transaction);
      
      // Convert Uint8Array to base64
      const signedBytes = signedTx.serialize();
      const signedBase64 = btoa(
        String.fromCharCode(...Array.from(signedBytes))
      );

      // 3. Execute order
      const result = await executeOrder(signedBase64, orderResponse.requestId);

      if (result.status === 'Failed') {
        throw new Error(result.error || 'Transaction failed');
      }

      return result;
    },
  });
}

