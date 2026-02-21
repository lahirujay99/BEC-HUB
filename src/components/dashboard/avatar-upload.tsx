'use client'

import { createClient } from "@/utils/supabase/client" // Use client utility
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Camera, Loader2, Trash2 } from "lucide-react"
import { useState, useRef } from "react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

export function AvatarUpload({
    uid,
    url,
    fallback,
    onUploadComplete
}: {
    uid: string
    url: string | null
    fallback: string
    onUploadComplete?: (url: string) => void
}) {
    const [uploading, setUploading] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const router = useRouter()

    async function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
        try {
            setUploading(true)

            if (!event.target.files || event.target.files.length === 0) {
                return
            }

            const file = event.target.files[0]
            const fileExt = file.name.split('.').pop()
            const fileName = `${uid}-${Math.random()}.${fileExt}`
            const filePath = `${fileName}`

            const supabase = createClient()

            // 1. Upload to Storage
            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, file)

            if (uploadError) {
                throw uploadError
            }

            // 2. Get Public URL
            const { data: { publicUrl } } = supabase.storage
                .from('avatars')
                .getPublicUrl(filePath)

            // 3. Update Profile in DB
            const { error: updateError } = await supabase
                .from('profiles')
                .update({
                    avatar_url: publicUrl,
                    updated_at: new Date().toISOString()
                })
                .eq('id', uid)

            if (updateError) {
                throw updateError
            }

            toast.success('Avatar updated!')
            router.refresh()
            if (onUploadComplete) onUploadComplete(publicUrl)

        } catch (error: unknown) {
            toast.error('Error uploading avatar')
            console.error(error)
        } finally {
            setUploading(false)
        }
    }

    async function handleRemove() {
        try {
            setUploading(true)
            const supabase = createClient()

            if (url) {
                // Extract file path from public URL
                // Format: .../avatars/filename.ext
                const path = url.split('/').pop() // Gets filename
                if (path) {
                    const { error: deleteError } = await supabase.storage
                        .from('avatars')
                        .remove([path])

                    if (deleteError) {
                        console.error('Error deleting file:', deleteError)
                        // Verify if it's a permission issue, but proceed to unlink profile anyway
                    }
                }
            }

            const { error } = await supabase
                .from('profiles')
                .update({
                    avatar_url: null,
                    updated_at: new Date().toISOString()
                })
                .eq('id', uid)

            if (error) throw error

            toast.success('Avatar removed')
            router.refresh()
            if (onUploadComplete) onUploadComplete('')
        } catch (error: unknown) {
            toast.error('Error removing avatar')
            console.error(error)
        } finally {
            setUploading(false)
        }
    }

    return (
        <div className="relative">
            <Avatar className="h-24 w-24 border-4 border-white shadow-sm cursor-pointer hover:opacity-90 transition-opacity" onClick={() => fileInputRef.current?.click()}>
                <AvatarImage src={url ?? undefined} className="object-cover" />
                <AvatarFallback className="bg-slate-100 text-slate-600 text-2xl font-bold">
                    {fallback}
                </AvatarFallback>

                {uploading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-full">
                        <Loader2 className="h-6 w-6 text-white animate-spin" />
                    </div>
                )}
            </Avatar>

            <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
                {url && (
                    <Button
                        variant="destructive"
                        size="icon"
                        className="h-8 w-8 rounded-full shadow-md"
                        onClick={(e) => {
                            e.stopPropagation()
                            handleRemove()
                        }}
                        disabled={uploading}
                        title="Remove photo"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                )}

                <Button
                    variant="secondary"
                    size="icon"
                    className="h-8 w-8 rounded-full shadow-md"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                >
                    <Camera className="h-4 w-4 text-slate-700" />
                </Button>
            </div>

            <input
                type="file"
                id="single"
                accept="image/*"
                onChange={handleUpload}
                ref={fileInputRef}
                className="hidden"
                disabled={uploading}
            />
        </div>
    )
}
