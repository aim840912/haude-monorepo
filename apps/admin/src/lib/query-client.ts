import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import logger from './logger'

/** Tests build their own; the app shares `queryClient` below */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => logger.error('[query] 讀取失敗', { queryKey: query.queryKey, error }),
    }),
    mutationCache: new MutationCache({
      onError: (error) => logger.error('[mutation] 寫入失敗', { error }),
    }),
    defaultOptions: {
      // The default waits for the connection to return: saves would hang and lists look empty while offline
      mutations: { networkMode: 'always' },
      queries: {
        networkMode: 'always',
        // Never show a list from an earlier visit: the editors copy whole rows (stock included)
        // and send them back, so a stale row would overwrite newer data
        gcTime: 0,
        // The API allows 3 requests per second per route; one retry after a second gets past it
        retry: (failures, error) =>
          failures < 1 && isAxiosError(error) && error.response?.status === 429,
        retryDelay: 1000,
        refetchOnWindowFocus: false,
      },
    },
  })
}

export const queryClient = createQueryClient()
