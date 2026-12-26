import type { CreateScheduleData, UpdateScheduleData } from '@haude/types'
import { schedulesApi } from '../services/api'
import { useApiMutation, useApiQuery } from '../lib/use-api'

const KEY = ['schedules']

export function useSchedules() {
  const { data, isLoading, error, refetch } = useApiQuery({
    queryKey: KEY,
    load: schedulesApi.getAllAdmin,
    errorText: '載入擺攤行程失敗',
  })
  const create = useApiMutation({
    send: (data: CreateScheduleData) => schedulesApi.create(data),
    refresh: [KEY],
    errorText: '新增失敗',
  })
  const update = useApiMutation({
    send: ({ id, data }: { id: string; data: UpdateScheduleData }) => schedulesApi.update(id, data),
    refresh: [KEY],
    errorText: '更新失敗',
  })
  const remove = useApiMutation({
    send: (id: string) => schedulesApi.delete(id),
    refresh: [KEY],
    errorText: '刪除失敗',
  })

  return {
    schedules: data ?? [],
    isLoading,
    error,
    refetch,
    createSchedule: async (data: CreateScheduleData) => (await create.submit(data)).ok,
    updateSchedule: async (id: string, data: UpdateScheduleData) => (await update.submit({ id, data })).ok,
    deleteSchedule: async (id: string) => (await remove.submit(id)).ok,
    isCreating: create.isPending,
    isUpdating: update.isPending,
    isDeleting: remove.isPending,
  }
}
