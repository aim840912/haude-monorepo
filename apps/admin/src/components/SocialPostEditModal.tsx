import { useState } from 'react'
import { useFormFields } from '../hooks/useFormFields'
import type { CreateSocialPostData } from '../hooks/useSocialPosts'
import type { SocialPost } from '../services/api'
import { EditModal } from './edit/EditModal'
import { SelectField, TextField } from './edit/fields'

const PLATFORMS: Record<SocialPost['platform'], string> = { instagram: 'Instagram', facebook: 'Facebook' }
const URL_EXAMPLES: Record<SocialPost['platform'], string> = {
  instagram: 'https://www.instagram.com/p/...',
  facebook: 'https://www.facebook.com/...',
}

interface SocialPostEditModalProps {
  post: SocialPost | null // null = 新增模式
  isLoading: boolean
  onClose: () => void
  onSave: (data: CreateSocialPostData) => Promise<boolean>
}

export function SocialPostEditModal({ post, isLoading, onClose, onSave }: SocialPostEditModalProps) {
  const [error, setError] = useState<string | null>(null)
  const { values, bind } = useFormFields({
    platform: post?.platform ?? ('instagram' as SocialPost['platform']),
    url: post?.url ?? '',
    title: post?.title ?? '',
  })

  const handleSubmit = async () => {
    if (!values.url.trim()) return setError('請貼上貼文網址')
    setError(null)
    const saved = await onSave({ platform: values.platform, url: values.url.trim(), title: values.title.trim() })
    if (saved) onClose()
    else setError('儲存失敗，請確認網址正確後再試')
  }

  return (
    <EditModal
      title={post ? '編輯社群貼文' : '新增社群貼文'}
      submitLabel={post ? '更新' : '新增'}
      error={error}
      isSaving={isLoading}
      onCancel={onClose}
      onSubmit={handleSubmit}
    >
      <SelectField label="平台" required options={PLATFORMS} {...bind('platform')} />
      <TextField
        label="貼文網址"
        required
        type="url"
        placeholder={URL_EXAMPLES[values.platform]}
        hint={`複製 ${PLATFORMS[values.platform]} 貼文的網址`}
        {...bind('url')}
      />
      <TextField label="標題/說明（選填）" placeholder="輸入標題或說明，方便管理" {...bind('title')} />
    </EditModal>
  )
}
