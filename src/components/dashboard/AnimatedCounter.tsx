"use client"

import React, { useEffect, useState } from 'react'

interface AnimatedCounterProps {
    value: number
    duration?: number
    prefix?: string
    suffix?: string
    isCurrency?: boolean
    className?: string
}

export function AnimatedCounter({
    value,
    duration = 1.5,
    prefix = "",
    suffix = "",
    isCurrency = false,
    className = ""
}: AnimatedCounterProps) {
    const [count, setCount] = useState(0)

    useEffect(() => {
        let startTime: number
        let animationFrame: number

        const updateCount = (timestamp: number) => {
            if (!startTime) startTime = timestamp
            const progress = (timestamp - startTime) / (duration * 1000)

            if (progress < 1) {
                // Ease out expo: starts fast, slows down
                const easeOutExpo = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress)
                setCount(value * easeOutExpo)
                animationFrame = requestAnimationFrame(updateCount)
            } else {
                setCount(value)
            }
        }

        animationFrame = requestAnimationFrame(updateCount)

        return () => cancelAnimationFrame(animationFrame)
    }, [value, duration])

    const formattedValue = () => {
        if (isCurrency && count > 1000000) {
            return `${prefix}${(count / 1000000).toFixed(1)}M${suffix}`
        }
        return `${prefix}${Math.round(count)}${suffix}`
    }

    return (
        <span className={className}>
            {formattedValue()}
        </span>
    )
}
