import { defineStore } from 'pinia'

interface Profile {
  user_id?: string
  full_name: string | null
  about: string | null
  avatar_url: string | null
}

export const useProfileStore = defineStore('profile', () => {
  const config = useRuntimeConfig()
  const { token } = useAuth()
  const profile = ref<Profile | null>(null)

  async function fetchProfile() {
    const data = await $fetch<Profile>(`${config.public.apiBaseUrl}/profile`, {
      headers: { Authorization: `Bearer ${token.value}` },
    })
    profile.value = data
    return data
  }

  async function updateProfile(body: { full_name?: string; about?: string }) {
    const data = await $fetch<any>(`${config.public.apiBaseUrl}/profile`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token.value}` },
      body,
    })
    if (profile.value) {
      profile.value = { ...profile.value, ...body }
    }
    return data
  }

  async function changePassword(current_password: string, new_password: string) {
    return await $fetch(`${config.public.apiBaseUrl}/profile/password`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token.value}` },
      body: { current_password, new_password },
    })
  }

  async function uploadAvatar(file: File) {
    const formData = new FormData()
    formData.append('avatar', file)
    const data = await $fetch<any>(`${config.public.apiBaseUrl}/profile/avatar`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token.value}` },
      body: formData,
    })
    if (profile.value) {
      profile.value.avatar_url = data.public_url
    }
    return data
  }

  return { profile, fetchProfile, updateProfile, changePassword, uploadAvatar }
})
