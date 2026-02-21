import { MinDetailView, type MINDetail } from "@/components/inventory/MinDetailView"
import { getMinDetail } from "@/app/dashboard/projects/[id]/inventory/actions"
import { notFound } from "next/navigation"

export default async function MinDetailPage({
    params
}: {
    params: Promise<{ id: string; minId: string }>
}) {
    const { id, minId } = await params
    const min = await getMinDetail(minId)

    if (!min) {
        notFound()
    }

    return <MinDetailView min={min as unknown as MINDetail} projectId={id} />
}
