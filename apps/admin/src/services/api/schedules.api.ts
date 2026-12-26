import type { CreateScheduleData, Schedule, UpdateScheduleData } from '@haude/types'
import { api } from './client'

// ==================== Schedules API (擺攤行程) ====================

export const schedulesApi = {
  getAllAdmin: () => api.get<Schedule[]>('/admin/schedules'),
  create: (data: CreateScheduleData) => api.post<Schedule>('/admin/schedules', data),
  update: (id: string, data: UpdateScheduleData) => api.put<Schedule>(`/admin/schedules/${id}`, data),
  delete: (id: string) => api.delete(`/admin/schedules/${id}`),
}
