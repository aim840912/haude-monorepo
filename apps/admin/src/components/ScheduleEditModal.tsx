import { useState } from 'react'
import { EVENT_STATUS_LABELS, type CreateScheduleData, type Schedule } from '@haude/types'
import { useFormFields } from '../hooks/useFormFields'
import { EditModal } from './edit/EditModal'
import { CheckboxField, SelectField, TextAreaField, TextField } from './edit/fields'

interface ScheduleEditModalProps {
  schedule: Schedule | null // null = 新增模式
  isLoading: boolean
  onClose: () => void
  onSave: (data: CreateScheduleData) => Promise<boolean>
}

export function ScheduleEditModal({ schedule, isLoading, onClose, onSave }: ScheduleEditModalProps) {
  const [error, setError] = useState<string | null>(null)
  const { values, bind } = useFormFields({
    title: schedule?.title || '',
    location: schedule?.location || '',
    date: schedule?.date.slice(0, 10) || '',
    time: schedule?.time || '',
    status: schedule?.status || ('upcoming' as Schedule['status']),
    products: schedule?.products?.join(', ') || '',
    description: schedule?.description || '',
    contact: schedule?.contact || '',
    specialOffer: schedule?.specialOffer || '',
    weatherNote: schedule?.weatherNote || '',
    isActive: schedule?.isActive ?? true,
  })

  const handleSubmit = async () => {
    if (!values.title.trim()) return setError('行程名稱不能為空')
    if (!values.date) return setError('請選擇日期')
    if (!values.location.trim()) return setError('地點不能為空')
    setError(null)

    const saved = await onSave({
      ...values,
      title: values.title.trim(),
      location: values.location.trim(),
      products: values.products
        .split(/[,，]/)
        .map((product) => product.trim())
        .filter(Boolean),
      description: values.description.trim(),
      contact: values.contact.trim(),
      specialOffer: values.specialOffer.trim(),
      weatherNote: values.weatherNote.trim(),
    })
    if (saved) onClose()
    else setError('儲存失敗，請稍後再試')
  }

  return (
    <EditModal
      title={schedule ? '編輯行程' : '新增行程'}
      submitLabel={schedule ? '儲存變更' : '新增行程'}
      error={error}
      isSaving={isLoading}
      onCancel={onClose}
      onSubmit={handleSubmit}
    >
      <TextField label="行程名稱" required {...bind('title')} />
      <div className="grid grid-cols-2 gap-4">
        <TextField label="日期" required type="date" {...bind('date')} />
        <TextField label="時間" placeholder="例：09:00 - 17:00" {...bind('time')} />
      </div>
      <TextField label="地點" required {...bind('location')} />
      <div className="grid grid-cols-2 gap-4">
        <TextField label="聯絡方式" placeholder="例：0912-345-678" {...bind('contact')} />
        <SelectField label="狀態" options={EVENT_STATUS_LABELS} {...bind('status')} />
      </div>
      <TextField
        label="販售產品"
        placeholder="例：高山茶, 烏龍茶, 紅茶"
        hint="多個產品請用逗號分隔"
        {...bind('products')}
      />
      <TextField label="特別優惠" placeholder="例：現場購買享 9 折優惠" {...bind('specialOffer')} />
      <TextField label="天氣備註" placeholder="例：雨天照常營業" {...bind('weatherNote')} />
      <TextAreaField label="行程描述" {...bind('description')} />
      <CheckboxField label="上架（取消勾選後，網站上看不到）" {...bind('isActive')} />
    </EditModal>
  )
}
