'use client'

import { useState } from 'react'
import { Button } from "@/components/ui/button"
import { Send, Loader2 } from "lucide-react"
import { generateWeeklyDigest } from '@/lib/actions/digest'
import { toast } from "sonner"

export function GenerateDigestButton() {
    const [loading, setLoading] = useState(false)

    const handleGenerate = async () => {
        setLoading(true)
        try {
            const result = await generateWeeklyDigest()
            if (result.success) {
                toast.success(result.message)
            } else {
                toast.error(result.message || 'Failed to generate digest')
            }
        } catch (error) {
            toast.error('An unexpected error occurred')
            console.error(error)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Button
            onClick={handleGenerate}
            disabled={loading}
            className="bg-slate-900 hover:bg-slate-800 text-white"
        >
            {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
                <Send className="mr-2 h-4 w-4" />
            )}
            Send Weekly Digest
        </Button>
    )
}
