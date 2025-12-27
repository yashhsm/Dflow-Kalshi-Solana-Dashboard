import { useQuery } from '@tanstack/react-query';
import { getSolPrice } from '@/lib/api/price';

export function usePrice() {
  return useQuery({
    queryKey: ['sol-price'],
    queryFn: getSolPrice,
    refetchInterval: 1000, // Poll every 1 second
    staleTime: 500, // Consider data stale after 500ms
  });
}

