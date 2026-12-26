import type { Location, UpdateLocationData } from '@haude/types'
import { useEntityEditor } from '../hooks/useEntityEditor'
import { useFormFields } from '../hooks/useFormFields'
import { locationImagesApi } from '../services/api'
import { EditModal } from './edit/EditModal'
import { EntityImages } from './edit/EntityImages'
import { CheckboxField, RadioField, TextField } from './edit/fields'

interface LocationEditModalProps {
  location: Location
  isLoading: boolean
  onClose: () => void
  onUpdate: (id: string, data: UpdateLocationData) => Promise<boolean>
  onDelete: (id: string) => Promise<unknown>
}

/** null when blank, undefined when it is not a valid coordinate */
function parseCoordinate(raw: string, limit: number): number | null | undefined {
  if (raw.trim() === '') return null
  const value = Number(raw)
  return Number.isFinite(value) && Math.abs(value) <= limit ? value : undefined
}

export function LocationEditModal({ location, isLoading, onClose, onUpdate, onDelete }: LocationEditModalProps) {
  const editor = useEntityEditor({
    kind: 'locations',
    entity: location,
    imagesApi: locationImagesApi,
    onUpdate,
    onDelete,
    onClose,
  })
  const { values, bind, set } = useFormFields({
    name: editor.isDraft ? '' : location.name,
    title: location.title || '',
    address: location.address || '',
    landmark: location.landmark || '',
    phone: location.phone || '',
    lineId: location.lineId || '',
    hours: location.hours || '',
    closedDays: location.closedDays || '',
    parking: location.parking || '',
    publicTransport: location.publicTransport || '',
    lat: location.lat || '',
    lng: location.lng || '',
    isMain: location.isMain,
    isActive: location.isActive,
  })

  const handleSubmit = () => {
    if (!values.name.trim()) return editor.setError('門市名稱不能為空')
    if (!values.address.trim()) return editor.setError('地址不能為空')
    const lat = parseCoordinate(values.lat, 90)
    const lng = parseCoordinate(values.lng, 180)
    if (lat === undefined || lng === undefined || (lat === null) !== (lng === null)) {
      return editor.setError('座標要兩個一起填，例如 23.4561 和 120.4628；不確定就都留空')
    }

    void editor.save({
      name: values.name.trim(),
      title: values.title.trim(),
      address: values.address.trim(),
      landmark: values.landmark.trim(),
      phone: values.phone.trim(),
      lineId: values.lineId.trim(),
      hours: values.hours.trim(),
      closedDays: values.closedDays.trim(),
      parking: values.parking.trim(),
      publicTransport: values.publicTransport.trim(),
      lat,
      lng,
      isMain: values.isMain,
      isActive: values.isActive,
    })
  }

  // Google Maps copies both numbers at once: "23.4561, 120.4628"
  const handleLatitudeChange = (value: string) => {
    const [lat, lng] = value.split(',')
    set({ lat: lat.trim(), ...(lng !== undefined && { lng: lng.trim() }) })
  }

  return (
    <EditModal
      title={editor.isDraft ? '新增門市據點' : '編輯門市據點'}
      submitLabel={editor.isDraft ? '新增門市' : '儲存變更'}
      error={editor.error}
      isSaving={isLoading}
      isCancelling={editor.isCancelling}
      onCancel={editor.cancel}
      onSubmit={handleSubmit}
    >
      <div className="grid grid-cols-2 gap-4">
        <TextField label="門市名稱" required {...bind('name')} />
        <TextField label="副標題" placeholder="例：總店" {...bind('title')} />
      </div>
      <TextField label="地址" required {...bind('address')} />
      <div>
        <div className="grid grid-cols-2 gap-4">
          <TextField
            label="緯度"
            inputMode="decimal"
            placeholder="例：23.4561"
            value={values.lat}
            onChange={handleLatitudeChange}
          />
          <TextField label="經度" inputMode="decimal" placeholder="例：120.4628" {...bind('lng')} />
        </div>
        <p className="mt-1 text-xs text-gray-500">
          地圖標記和導航用的位置，改地址時要一起改。在 Google
          地圖對地點按右鍵複製，貼到緯度欄會自動拆成兩欄。留空則用地址導航，地圖上不顯示標記。
        </p>
      </div>
      <TextField label="地標" placeholder="例：7-11 旁邊" {...bind('landmark')} />
      <div className="grid grid-cols-2 gap-4">
        <TextField label="電話" {...bind('phone')} />
        <TextField label="LINE ID" {...bind('lineId')} />
        <TextField label="營業時間" placeholder="例：09:00 - 18:00" {...bind('hours')} />
        <TextField label="公休日" placeholder="例：週一公休" {...bind('closedDays')} />
        <TextField label="停車資訊" placeholder="例：有專屬停車場" {...bind('parking')} />
        <TextField label="大眾運輸" placeholder="例：捷運站步行 5 分鐘" {...bind('publicTransport')} />
      </div>
      <EntityImages label="門市圖片" disabled={isLoading || editor.isCancelling} {...editor.images} />
      <CheckboxField label="設為主要門市" {...bind('isMain')} />
      <RadioField label="營業狀態" on="營業中" off="已關閉" {...bind('isActive')} />
    </EditModal>
  )
}
