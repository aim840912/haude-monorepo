import { useState } from 'react'
import { useFormFields } from '../hooks/useFormFields'
import { apiErrorMessage } from '../lib/use-api'
import logger from '../lib/logger'
import { discountsApi, type DiscountCode } from '../services/api'
import { EditModal } from './edit/EditModal'
import { CheckboxField, NumberField, SelectField, TextField } from './edit/fields'

const DISCOUNT_TYPES: Record<DiscountCode['discountType'], string> = {
  PERCENTAGE: '百分比折扣',
  FIXED: '固定金額折抵',
}

/** null clears a field; undefined would leave the old value in place */
const orNull = (value: number | '') => (value === '' ? null : value)

interface DiscountEditModalProps {
  discount: DiscountCode | null // null = 新增模式
  onClose: () => void
  onSaved: () => void
}

export function DiscountEditModal({ discount, onClose, onSaved }: DiscountEditModalProps) {
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const { values, bind, set } = useFormFields({
    code: discount?.code ?? '',
    description: discount?.description ?? '',
    discountType: discount?.discountType ?? ('PERCENTAGE' as DiscountCode['discountType']),
    discountValue: (discount?.discountValue ?? 10) as number | '',
    minOrderAmount: (discount?.minOrderAmount ?? '') as number | '',
    maxDiscount: (discount?.maxDiscount ?? '') as number | '',
    usageLimit: (discount?.usageLimit ?? '') as number | '',
    perUserLimit: (discount?.perUserLimit ?? 1) as number | '',
    startDate: discount?.startDate?.slice(0, 10) ?? '',
    endDate: discount?.endDate?.slice(0, 10) ?? '',
    isActive: discount?.isActive ?? true,
  })
  const isPercentage = values.discountType === 'PERCENTAGE'

  const handleSubmit = async () => {
    const discountValue = Number(values.discountValue)
    const perUserLimit = Number(values.perUserLimit)
    if (!values.code.trim()) return setError('折扣碼不能為空')
    if (discountValue < 1) return setError('折扣值至少為 1')
    if (isPercentage && discountValue > 100) return setError('百分比折扣不能超過 100')
    if (perUserLimit < 1) return setError('每人使用次數至少為 1')

    setError(null)
    setIsSaving(true)
    try {
      const payload = {
        code: values.code.toUpperCase().trim(),
        description: values.description.trim(),
        discountType: values.discountType,
        discountValue,
        minOrderAmount: orNull(values.minOrderAmount),
        maxDiscount: orNull(values.maxDiscount),
        usageLimit: orNull(values.usageLimit),
        perUserLimit,
        startDate: values.startDate || null,
        endDate: values.endDate || null,
        isActive: values.isActive,
      }
      if (discount) await discountsApi.update(discount.id, payload)
      else await discountsApi.create(payload)
      onSaved()
    } catch (err) {
      logger.error('儲存折扣碼失敗', { error: err })
      setError(apiErrorMessage(err, '儲存失敗，請稍後再試'))
      setIsSaving(false)
    }
  }

  return (
    <EditModal
      title={discount ? '編輯折扣碼' : '新增折扣碼'}
      submitLabel={discount ? '更新' : '建立'}
      error={error}
      isSaving={isSaving}
      onCancel={onClose}
      onSubmit={handleSubmit}
    >
      <TextField
        label="折扣碼"
        required
        placeholder="例：WELCOME2024"
        className="font-mono"
        disabled={!!discount}
        hint={discount && '折扣碼建立後無法修改'}
        value={values.code}
        onChange={(code) => set({ code: code.toUpperCase() })}
      />
      <TextField label="描述" placeholder="例：新會員首購優惠" {...bind('description')} />
      <div className="grid grid-cols-2 gap-4">
        <SelectField label="折扣類型" required options={DISCOUNT_TYPES} {...bind('discountType')} />
        <NumberField
          label={isPercentage ? '折扣值 (%)' : '折扣值 (NT$)'}
          required
          min={1}
          max={isPercentage ? 100 : undefined}
          {...bind('discountValue')}
        />
        <NumberField label="最低訂單金額" placeholder="無限制" min={0} {...bind('minOrderAmount')} />
        <NumberField label="最高折扣金額" placeholder="無限制" min={0} {...bind('maxDiscount')} />
        <NumberField label="總使用次數限制" placeholder="無限制" min={1} {...bind('usageLimit')} />
        <NumberField label="每人使用次數" min={1} {...bind('perUserLimit')} />
        <TextField label="開始日期" type="date" {...bind('startDate')} />
        <TextField label="結束日期" type="date" {...bind('endDate')} />
      </div>
      <CheckboxField label="啟用此折扣碼" {...bind('isActive')} />
    </EditModal>
  )
}
