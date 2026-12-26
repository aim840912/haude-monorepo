import { EVENT_STATUS_LABELS, FARM_TOUR_TYPE_LABELS, type FarmTour, type UpdateFarmTourData } from '@haude/types'
import { useEntityEditor } from '../hooks/useEntityEditor'
import { useFormFields } from '../hooks/useFormFields'
import { farmTourImagesApi } from '../services/api'
import { EditModal } from './edit/EditModal'
import { EntityImages } from './edit/EntityImages'
import { CheckboxField, NumberField, SelectField, TextAreaField, TextField } from './edit/fields'

interface FarmTourEditModalProps {
  farmTour: FarmTour
  isLoading: boolean
  onClose: () => void
  onUpdate: (id: string, data: UpdateFarmTourData) => Promise<boolean>
  onDelete: (id: string) => Promise<unknown>
}

export function FarmTourEditModal({ farmTour, isLoading, onClose, onUpdate, onDelete }: FarmTourEditModalProps) {
  const editor = useEntityEditor({
    kind: 'farm-tours',
    entity: farmTour,
    imagesApi: farmTourImagesApi,
    onUpdate,
    onDelete,
    onClose,
  })
  const { values, bind } = useFormFields({
    name: editor.isDraft ? '' : farmTour.name,
    description: farmTour.description || '',
    date: farmTour.date?.slice(0, 10) || '',
    startTime: farmTour.startTime || '',
    endTime: farmTour.endTime || '',
    price: (farmTour.price || '') as number | '',
    maxParticipants: (farmTour.maxParticipants || 20) as number | '',
    location: farmTour.location || '',
    type: farmTour.type,
    status: farmTour.status,
    isActive: farmTour.isActive,
  })

  const handleSubmit = () => {
    const price = Number(values.price)
    const maxParticipants = Number(values.maxParticipants)
    if (!values.name.trim()) return editor.setError('活動名稱不能為空')
    if (!values.date) return editor.setError('請選擇日期')
    if (!values.startTime || !values.endTime) return editor.setError('請填寫開始與結束時間')
    if (!values.location.trim()) return editor.setError('請填寫地點')
    if (price < 0) return editor.setError('價格不能為負數')
    if (maxParticipants < 1) return editor.setError('人數上限至少為 1')

    void editor.save({
      ...values,
      name: values.name.trim(),
      description: values.description.trim(),
      location: values.location.trim(),
      price,
      maxParticipants,
    })
  }

  return (
    <EditModal
      title={editor.isDraft ? '新增活動' : '編輯活動'}
      submitLabel={editor.isDraft ? '新增活動' : '儲存變更'}
      error={editor.error}
      isSaving={isLoading}
      isCancelling={editor.isCancelling}
      onCancel={editor.cancel}
      onSubmit={handleSubmit}
    >
      <TextField label="活動名稱" required {...bind('name')} />
      <div className="grid grid-cols-2 gap-4">
        <SelectField label="活動類型" options={FARM_TOUR_TYPE_LABELS} {...bind('type')} />
        <SelectField label="狀態" options={EVENT_STATUS_LABELS} {...bind('status')} />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <TextField label="日期" required type="date" {...bind('date')} />
        <TextField label="開始時間" required type="time" {...bind('startTime')} />
        <TextField label="結束時間" required type="time" {...bind('endTime')} />
      </div>
      <TextField label="地點" required {...bind('location')} />
      <div className="grid grid-cols-2 gap-4">
        <NumberField label="價格 (NT$)" min={0} {...bind('price')} />
        <NumberField label="人數上限" min={1} {...bind('maxParticipants')} />
      </div>
      <TextAreaField label="活動描述" rows={4} {...bind('description')} />
      <EntityImages label="活動圖片" disabled={isLoading || editor.isCancelling} {...editor.images} />
      <CheckboxField label="上架（取消勾選後，網站上看不到也不能預約）" {...bind('isActive')} />
    </EditModal>
  )
}
