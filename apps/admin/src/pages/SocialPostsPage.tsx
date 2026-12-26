import { useState } from 'react'
import { Edit, Trash2, ExternalLink, Facebook, Instagram, ToggleLeft, ToggleRight } from 'lucide-react'
import type { SocialPost } from '../services/api'
import { useSocialPosts } from '../hooks/useSocialPosts'
import { SocialPostEditModal } from '../components/SocialPostEditModal'
import { ListPage } from '../components/ListPage'
import { ConfirmDialog } from '../components/ConfirmDialog'

// 平台圖示
const platformIcons: Record<SocialPost['platform'], typeof Facebook> = {
  facebook: Facebook,
  instagram: Instagram,
}

// 平台名稱
const platformLabels: Record<SocialPost['platform'], string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
}

// 平台顏色
const platformColors: Record<SocialPost['platform'], string> = {
  facebook: 'text-blue-600 bg-blue-50',
  instagram: 'text-pink-600 bg-pink-50',
}

export function SocialPostsPage() {
  const [editingPost, setEditingPost] = useState<SocialPost | null>(null)
  const [deletingPost, setDeletingPost] = useState<SocialPost | null>(null)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const { posts, isLoading, error, refetch, createPost, updatePost, deletePost, isCreating, isUpdating, isDeleting } = useSocialPosts()

  const handleToggleActive = async (post: SocialPost) => {
    await updatePost(post.id, { isActive: !post.isActive })
  }

  return (
    <ListPage
      title="社群貼文管理"
      isLoading={isLoading}
      error={error}
      onRefresh={refetch}
      create={{ label: '新增貼文', onClick: () => setIsCreateModalOpen(true) }}
      intro={
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
          <p className="text-sm text-blue-800">
            在這裡管理要嵌入到網站「社群動態」頁面的 Facebook 和 Instagram 貼文。
            只需要貼上貼文 URL，網站會自動顯示貼文內容。
          </p>
        </div>
      }
      columns={['排序', '平台', '標題/說明', '貼文網址', '狀態', '操作']}
      isEmpty={posts.length === 0}
      emptyText="尚無社群貼文，點擊「新增貼文」開始"
      footer={
        <>
          {/* 貼文數量統計 */}
          <div className="mt-4 text-sm text-gray-500">
            共 {posts.length} 個貼文，{posts.filter(p => p.isActive).length} 個啟用中
          </div>

          {isCreateModalOpen && (
            <SocialPostEditModal
              post={null}
              isLoading={isCreating}
              onClose={() => setIsCreateModalOpen(false)}
              onSave={createPost}
            />
          )}

          {editingPost && (
            <SocialPostEditModal
              post={editingPost}
              isLoading={isUpdating}
              onClose={() => setEditingPost(null)}
              onSave={(data) => updatePost(editingPost.id, data)}
            />
          )}

          {/* 刪除確認 Dialog */}
          {deletingPost && (
            <ConfirmDialog
              isOpen={!!deletingPost}
              isLoading={isDeleting}
              title="確認刪除"
              message={`確定要刪除此社群貼文嗎？此操作無法復原。`}
              confirmText="確認刪除"
              cancelText="取消"
              variant="danger"
              onConfirm={async () => {
                const success = await deletePost(deletingPost.id)
                if (success) {
                  setDeletingPost(null)
                }
              }}
              onCancel={() => setDeletingPost(null)}
            />
          )}
        </>
      }
    >
      {posts.map((post) => {
        const PlatformIcon = platformIcons[post.platform]
        return (
          <tr key={post.id} className="hover:bg-gray-50">
            <td className="px-6 py-4 whitespace-nowrap">
              <span className="text-gray-500 font-mono">{post.sortOrder + 1}</span>
            </td>
            <td className="px-6 py-4 whitespace-nowrap">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-medium ${platformColors[post.platform]}`}>
                <PlatformIcon className="w-4 h-4" />
                {platformLabels[post.platform]}
              </span>
            </td>
            <td className="px-6 py-4">
              <div className="font-medium text-gray-900">
                {post.title || <span className="text-gray-400 italic">無標題</span>}
              </div>
            </td>
            <td className="px-6 py-4">
              <a
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 hover:underline max-w-xs truncate"
              >
                <span className="truncate">{post.url}</span>
                <ExternalLink className="w-3 h-3 flex-shrink-0" />
              </a>
            </td>
            <td className="px-6 py-4 whitespace-nowrap">
              <button
                onClick={() => handleToggleActive(post)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-medium transition-colors ${
                  post.isActive
                    ? 'bg-green-100 text-green-800 hover:bg-green-200'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {post.isActive ? (
                  <>
                    <ToggleRight className="w-4 h-4" />
                    啟用
                  </>
                ) : (
                  <>
                    <ToggleLeft className="w-4 h-4" />
                    停用
                  </>
                )}
              </button>
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-right">
              <button
                onClick={() => setEditingPost(post)}
                className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="編輯貼文"
              >
                <Edit className="w-4 h-4" />
              </button>
              <button
                onClick={() => setDeletingPost(post)}
                className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="刪除貼文"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </td>
          </tr>
        )
      })}
    </ListPage>
  )
}
