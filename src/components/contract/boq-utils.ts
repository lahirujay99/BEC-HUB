import { BOQRow } from "@/lib/schemas/boq-extraction"

export const compressImage = async (file: File): Promise<File> => {
    return new Promise((resolve) => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        
        img.onload = () => {
            URL.revokeObjectURL(url);
            const canvas = document.createElement('canvas');
            
            const MAX_WIDTH = 1600;
            const MAX_HEIGHT = 1600;
            let width = img.width;
            let height = img.height;

            if (width > height) {
                if (width > MAX_WIDTH) {
                    height *= MAX_WIDTH / width;
                    width = MAX_WIDTH;
                }
            } else {
                if (height > MAX_HEIGHT) {
                    width *= MAX_HEIGHT / height;
                    height = MAX_HEIGHT;
                }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            
            if (!ctx) return resolve(file);
            
            ctx.drawImage(img, 0, 0, width, height);
            
            canvas.toBlob((blob) => {
                if (blob) {
                    const newName = file.name.replace(/\.[^/.]+$/, "") + "_compressed.jpg";
                    resolve(new File([blob], newName, { type: 'image/jpeg' }));
                } else {
                    resolve(file);
                }
            }, 'image/jpeg', 0.85);
        };
        
        img.onerror = () => {
            URL.revokeObjectURL(url);
            resolve(file);
        };
        
        img.src = url;
    });
};

export const CONFIDENCE_THRESHOLD = 0.80

export const getConfidenceBadge = (confidence: number) => {
    if (confidence === 0) return null
    if (confidence === 1.0) return { color: 'bg-indigo-100 text-indigo-700 border-indigo-200', icon: '✅', label: 'Verified' }
    if (confidence >= 0.90) return { color: 'bg-green-100 text-green-700 border-green-200', icon: '🟢', label: 'High' }
    if (confidence >= CONFIDENCE_THRESHOLD) return { color: 'bg-emerald-50 text-emerald-600 border-emerald-200', icon: '🟢', label: 'Good' }
    if (confidence >= 0.60) return { color: 'bg-amber-50 text-amber-700 border-amber-300', icon: '🟡', label: 'Needs Review' }
    return { color: 'bg-red-50 text-red-700 border-red-300', icon: '🔴', label: 'Low — Review Required' }
}

export type PageStatus = 'empty' | 'ready' | 'processing' | 'done' | 'error'

export interface PageSlot {
    pageNumber: number
    file: File | null
    previewUrl: string | null
    status: PageStatus
    extractedRows: BOQRow[]
    rowCount: number
    confidence: number
    error: string | null
    progressMessage?: string
    progressPercent?: number
}
