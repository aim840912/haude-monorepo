import { useCallback } from 'react'
import { isAxiosError } from 'axios'
import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query'

/** The API's own reason when it gives one (e.g. "refund first"), otherwise the fallback */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const message = (error as { response?: { data?: { message?: unknown } } } | null)?.response?.data?.message
  if (typeof message === 'string' && message) return message
  if (Array.isArray(message) && message.length) return message.join('；')
  if (error instanceof Error && !isAxiosError(error)) return error.message
  return fallback
}

interface ApiQueryOptions<T> {
  queryKey: QueryKey
  load: () => Promise<{ data: T }>
  /** Shown when the API gives no reason */
  errorText: string
  enabled?: boolean
  /** Paged and filtered lists: show the old rows until the new ones arrive */
  keepPrevious?: boolean
  refetchInterval?: number
}

/** Read from the API. Every hook in hooks/ goes through this or useApiMutation. */
export function useApiQuery<T>({
  queryKey,
  load,
  errorText,
  enabled,
  keepPrevious,
  refetchInterval,
}: ApiQueryOptions<T>) {
  const query = useQuery({
    queryKey,
    queryFn: async () => (await load()).data,
    enabled,
    placeholderData: keepPrevious ? keepPreviousData : undefined,
    refetchInterval,
  })
  const { refetch: refetchQuery } = query
  // Takes no argument, so it can be passed straight to onClick
  const refetch = useCallback(async () => {
    await refetchQuery()
  }, [refetchQuery])

  return {
    data: query.data,
    /** First load only; use isFetching for "anything in flight" */
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isPlaceholderData: query.isPlaceholderData,
    cause: query.error,
    error: query.error ? apiErrorMessage(query.error, errorText) : null,
    refetch,
  }
}

type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string }

interface ApiMutationOptions<Vars, T> {
  send: (vars: Vars) => Promise<{ data: T }>
  /** Query key prefixes to reload afterwards; `submit` resolves once they are fresh */
  refresh?: QueryKey[]
  /** Reload after a failure too. Not for edits: if the reload also fails, the page error replaces the open form */
  refreshOnError?: boolean
  errorText: string
}

/** Write to the API. `submit` never throws. */
export function useApiMutation<Vars, T = unknown>({
  send,
  refresh = [],
  refreshOnError = false,
  errorText,
}: ApiMutationOptions<Vars, T>) {
  const client = useQueryClient()
  const reload = () => Promise.all(refresh.map((queryKey) => client.invalidateQueries({ queryKey })))
  const { mutateAsync, isPending } = useMutation({
    mutationFn: async (vars: Vars) => (await send(vars)).data,
    onSuccess: reload,
    onError: () => (refreshOnError ? reload() : undefined),
  })

  const submit = async (vars: Vars): Promise<ApiResult<T>> => {
    try {
      return { ok: true, data: await mutateAsync(vars) }
    } catch (error) {
      return { ok: false, error: apiErrorMessage(error, errorText) }
    }
  }

  return { submit, isPending }
}
