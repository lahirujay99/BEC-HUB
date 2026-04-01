'use client'

import { useState } from 'react'
import { uploadWeatherEvidence } from '@/app/dashboard/projects/[id]/logs/actions'
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { Camera, ImagePlus } from "lucide-react"

export function WeatherUploadDialog({ projectId, logId }: { projectId: string, logId: string }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)

    const formData = new FormData(event.currentTarget)
    const result = await uploadWeatherEvidence(logId, projectId, formData)

    if (result.success) {
      toast.success(result.message)
      setOpen(false)
    } else {
      toast.error(result.message)
    }
    setLoading(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="text-primary border-primary/20 hover:bg-primary/5">
          <Camera className="mr-2 h-4 w-4" />
          Add Photo
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Upload Weather Evidence</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid w-full items-center gap-1.5">
            <Label htmlFor="picture">Evidence Photo</Label>
            <div className="flex items-center gap-2 border-2 border-dashed rounded-md p-4 bg-slate-50">
               <ImagePlus className="h-6 w-6 text-slate-400" />
               <Input id="picture" name="file" type="file" accept="image/*" required className="bg-transparent border-0" />
            </div>
          </div>
          
          <div className="space-y-2">
             <Label>Notes (Optional)</Label>
             <Textarea name="notes" placeholder="e.g. Site flooded, no access." rows={2} />
          </div>

          <Button type="submit" disabled={loading} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
            {loading ? "Uploading..." : "Upload Photo"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}