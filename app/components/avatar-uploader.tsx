'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'

const MAX_FILE_SIZE = 5 * 1024 * 1024

type AvatarUploaderProps = {
  userId: string
  inputName: string
  initialValue?: string | null
  onValueChange?: (value: string) => void
  variant?: 'default' | 'compact'
}

function getFileExt(filename: string) {
  const parts = filename.split('.')
  return parts.length > 1 ? parts.pop()?.toLowerCase() ?? 'jpg' : 'jpg'
}

function AvatarPlaceholder() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-12 w-12 text-neutral-400">
      <path
        fill="currentColor"
        d="M12 12a4.25 4.25 0 1 0 0-8.5 4.25 4.25 0 0 0 0 8.5Zm0 2.25c-4.7 0-8.5 2.78-8.5 6.21 0 .57.46 1.04 1.04 1.04h14.92c.58 0 1.04-.47 1.04-1.04 0-3.43-3.8-6.21-8.5-6.21Z"
      />
    </svg>
  )
}

function CameraIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        fill="currentColor"
        d="M9.2 5.2a1.5 1.5 0 0 1 1.2-.6h3.2c.47 0 .92.22 1.2.6l.9 1.2h2.4a2.3 2.3 0 0 1 2.3 2.3v8a2.3 2.3 0 0 1-2.3 2.3H5.9a2.3 2.3 0 0 1-2.3-2.3v-8a2.3 2.3 0 0 1 2.3-2.3h2.4l.9-1.2Zm2.8 10.9a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Zm0-1.8a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6Z"
      />
    </svg>
  )
}

function getStatusText(isUploading: boolean, previewUrl: string) {
  if (isUploading) {
    return 'Polishing your new look...'
  }

  if (previewUrl) {
    return 'Love it. This photo will be saved when you continue.'
  }

  return 'No photo yet. Add one if you want your profile to feel more personal.'
}

function validateAvatarFile(file: File) {
  if (!file.type.startsWith('image/')) {
    return 'That file is not an image. Try PNG, JPG, or WEBP.'
  }

  if (file.size > MAX_FILE_SIZE) {
    return 'That one is too big. Keep it under 5 MB.'
  }

  return null
}

async function uploadAvatarAndGetPublicUrl(userId: string, file: File) {
  const supabase = createClient()
  const fileExt = getFileExt(file.name)
  const path = `${userId}/avatar-${Date.now()}.${fileExt}`

  const { error: uploadError } = await supabase.storage.from('avatars').upload(path, file, {
    upsert: true,
    contentType: file.type,
  })

  if (uploadError) {
    return { publicUrl: null, errorMessage: 'Upload hiccup. You can keep going and add a photo later.' }
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from('avatars').getPublicUrl(path)

  return { publicUrl, errorMessage: null }
}

function HiddenFileInput({
  inputId,
  isUploading,
  onChange,
}: {
  inputId: string
  isUploading: boolean
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void
}) {
  return (
    <input
      id={inputId}
      type="file"
      accept="image/*"
      onChange={onChange}
      disabled={isUploading}
      className="sr-only"
    />
  )
}

function AvatarPreview({
  previewUrl,
  size,
}: {
  previewUrl: string
  size: 'compact' | 'default'
}) {
  if (previewUrl) {
    return (
      <Image
        src={previewUrl}
        alt="Avatar preview"
        fill
        sizes={size === 'compact' ? '80px' : '112px'}
        unoptimized
        className="object-cover"
      />
    )
  }

  return (
    <div className="flex h-full w-full items-center justify-center">
      <AvatarPlaceholder />
    </div>
  )
}

function UploadingOverlay() {
  return (
    <span className="absolute inset-0 flex items-center justify-center bg-white/85 text-xs font-semibold text-neutral-700">
      Uploading...
    </span>
  )
}

function ErrorAlert({ message, compact = false }: { message: string; compact?: boolean }) {
  return (
    <p
      className={
        compact
          ? 'w-full rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 ring-1 ring-red-200'
          : 'mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200'
      }
      role="alert"
    >
      {message}
    </p>
  )
}

export function AvatarUploader({
  userId,
  inputName,
  initialValue,
  onValueChange,
  variant = 'default',
}: AvatarUploaderProps) {
  const [avatarUrl, setAvatarUrl] = useState(initialValue ?? '')
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [isUploading, setIsUploading] = useState(false)

  const inputId = `${inputName}-picker`
  const previewUrl = localPreviewUrl || avatarUrl

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl)
      }
    }
  }, [localPreviewUrl])

  function updateAvatarUrl(value: string) {
    setAvatarUrl(value)
    onValueChange?.(value)
  }
  const statusText = getStatusText(isUploading, previewUrl)

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) {
      return
    }

    const validationError = validateAvatarFile(file)
    if (validationError) {
      setErrorMessage(validationError)
      return
    }

    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl)
    }

    const localUrl = URL.createObjectURL(file)
    setLocalPreviewUrl(localUrl)
    setErrorMessage('')
    setIsUploading(true)

    try {
      const { publicUrl, errorMessage: uploadErrorMessage } = await uploadAvatarAndGetPublicUrl(
        userId,
        file
      )
      if (uploadErrorMessage || !publicUrl) {
        setErrorMessage(uploadErrorMessage ?? 'Upload hiccup. You can keep going and add a photo later.')
        return
      }

      updateAvatarUrl(publicUrl)
    } finally {
      setIsUploading(false)
    }
  }

  function clearAvatar() {
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl)
      setLocalPreviewUrl(null)
    }

    updateAvatarUrl('')
    setErrorMessage('')
  }

  if (variant === 'compact') {
    return (
      <div className="flex flex-col items-center gap-2">
        <input type="hidden" name={inputName} value={avatarUrl} />
        <HiddenFileInput inputId={inputId} isUploading={isUploading} onChange={handleFileChange} />

        <div className="relative rounded-full bg-gradient-to-br from-primary-100 via-white to-sky-100 p-1 shadow-sm">
          <label
            htmlFor={inputId}
            className="relative block h-20 w-20 cursor-pointer overflow-hidden rounded-full border-2 border-white bg-neutral-100 shadow-sm"
            aria-label={previewUrl ? 'Change photo' : 'Upload photo'}
          >
            <AvatarPreview previewUrl={previewUrl} size="compact" />

            {isUploading && <UploadingOverlay />}
          </label>
        </div>

        {previewUrl && (
          <button type="button" onClick={clearAvatar} className="text-xs font-medium text-neutral-500 hover:text-neutral-700">
            Remove
          </button>
        )}

        {errorMessage && <ErrorAlert message={errorMessage} compact />}
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-white/70 bg-white/70 p-5 shadow-sm backdrop-blur-sm">
      <input type="hidden" name={inputName} value={avatarUrl} />

      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-base font-semibold text-neutral-900">Profile photo</p>
          <p className="text-sm text-neutral-600">Optional. PNG, JPG, WEBP up to 5 MB.</p>
        </div>
      </div>

      <HiddenFileInput inputId={inputId} isUploading={isUploading} onChange={handleFileChange} />

      <div className="mt-5 flex flex-col items-center gap-4">
        <div className="relative rounded-full bg-gradient-to-br from-primary-100 via-white to-sky-100 p-1.5 shadow-md">
          <div className="relative h-28 w-28 overflow-hidden rounded-full border-2 border-white bg-neutral-100 shadow-sm">
            <AvatarPreview previewUrl={previewUrl} size="default" />
            {isUploading && <UploadingOverlay />}
          </div>

          <label
            htmlFor={inputId}
            className="absolute -bottom-1 -right-1 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-primary-500 text-white shadow-lg ring-2 ring-white transition hover:bg-primary-600"
            aria-label={previewUrl ? 'Change photo' : 'Upload photo'}
          >
            <CameraIcon />
          </label>
        </div>

        <p className="max-w-xs text-center text-base text-neutral-600">{statusText}</p>

        <div className="flex w-full items-center gap-2">
          <label
            htmlFor={inputId}
            className="btn-secondary flex-1 cursor-pointer text-center"
          >
            {previewUrl ? 'Swap photo' : 'Add photo'}
          </label>

          <button
            type="button"
            onClick={clearAvatar}
            disabled={!previewUrl}
            className="btn-secondary"
          >
            Remove
          </button>
        </div>
      </div>

      {errorMessage && <ErrorAlert message={errorMessage} />}
    </div>
  )
}
