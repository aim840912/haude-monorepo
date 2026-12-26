import { socialPostsApi, type SocialPost } from '../services/api'
import { useApiMutation, useApiQuery } from '../lib/use-api'

const KEY = ['social-posts']

export type CreateSocialPostData = Pick<SocialPost, 'platform' | 'url'> &
  Partial<Pick<SocialPost, 'title' | 'sortOrder' | 'isActive'>>

export type UpdateSocialPostData = Partial<CreateSocialPostData>

export function useSocialPosts() {
  const { data, isLoading, error, refetch } = useApiQuery({
    queryKey: KEY,
    load: socialPostsApi.getAllAdmin,
    errorText: '載入社群貼文失敗',
  })
  const create = useApiMutation({
    send: (data: CreateSocialPostData) => socialPostsApi.create(data),
    refresh: [KEY],
    errorText: '新增失敗',
  })
  const update = useApiMutation({
    send: ({ id, data }: { id: string; data: UpdateSocialPostData }) => socialPostsApi.update(id, data),
    refresh: [KEY],
    errorText: '更新失敗',
  })
  const remove = useApiMutation({
    send: (id: string) => socialPostsApi.delete(id),
    refresh: [KEY],
    errorText: '刪除失敗',
  })

  return {
    posts: data ?? [],
    isLoading,
    error,
    refetch,
    createPost: async (data: CreateSocialPostData) => (await create.submit(data)).ok,
    updatePost: async (id: string, data: UpdateSocialPostData) => (await update.submit({ id, data })).ok,
    deletePost: async (id: string) => (await remove.submit(id)).ok,
    isCreating: create.isPending,
    isUpdating: update.isPending,
    isDeleting: remove.isPending,
  }
}
