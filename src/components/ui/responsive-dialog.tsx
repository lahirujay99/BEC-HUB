import * as React from "react"
import { useMediaQuery } from "@/hooks/use-media-query"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
} from "@/components/ui/dialog"
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
    SheetFooter,
} from "@/components/ui/sheet"

interface ResponsiveDialogProps extends React.ComponentPropsWithoutRef<typeof Dialog> {
    children: React.ReactNode
}

export function ResponsiveDialog({ children, ...props }: ResponsiveDialogProps) {
    const isDesktop = useMediaQuery("(min-width: 768px)")

    if (isDesktop) {
        return (
            <Dialog {...props}>
                {children}
            </Dialog>
        )
    }

    return (
        <Sheet {...props}>
            {children}
        </Sheet>
    )
}

export function ResponsiveDialogTrigger({ className, children, ...props }: React.ComponentPropsWithoutRef<typeof DialogTrigger>) {
    const isDesktop = useMediaQuery("(min-width: 768px)")

    if (isDesktop) {
        return <DialogTrigger {...props} className={className}>{children}</DialogTrigger>
    }

    return <SheetTrigger {...props} className={className}>{children}</SheetTrigger>
}

export function ResponsiveDialogContent({ className, children, ...props }: React.ComponentPropsWithoutRef<typeof DialogContent>) {
    const isDesktop = useMediaQuery("(min-width: 768px)")

    if (isDesktop) {
        return (
            <DialogContent className={className} {...props}>
                {children}
            </DialogContent>
        )
    }

    return (
        <SheetContent side="bottom" className={`h-[95vh] rounded-t-2xl overflow-y-auto px-4 ${className || ""}`} {...props as any}>
            {children}
        </SheetContent>
    )
}

export function ResponsiveDialogHeader({ className, ...props }: React.ComponentPropsWithoutRef<typeof DialogHeader>) {
    const isDesktop = useMediaQuery("(min-width: 768px)")

    if (isDesktop) {
        return <DialogHeader className={className} {...props} />
    }

    return <SheetHeader className={`text-left ${className || ""}`} {...props} />
}

export function ResponsiveDialogTitle({ className, ...props }: React.ComponentPropsWithoutRef<typeof DialogTitle>) {
    const isDesktop = useMediaQuery("(min-width: 768px)")

    if (isDesktop) {
        return <DialogTitle className={className} {...props} />
    }

    return <SheetTitle className={className} {...props} />
}

export function ResponsiveDialogDescription({ className, ...props }: React.ComponentPropsWithoutRef<typeof DialogDescription>) {
    const isDesktop = useMediaQuery("(min-width: 768px)")

    if (isDesktop) {
        return <DialogDescription className={className} {...props} />
    }

    return <SheetDescription className={className} {...props} />
}

export function ResponsiveDialogFooter({ className, ...props }: React.ComponentPropsWithoutRef<typeof DialogFooter>) {
    const isDesktop = useMediaQuery("(min-width: 768px)")

    if (isDesktop) {
        return <DialogFooter className={className} {...props} />
    }

    return <SheetFooter className={`flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 mt-4 ${className || ""}`} {...props} />
}
