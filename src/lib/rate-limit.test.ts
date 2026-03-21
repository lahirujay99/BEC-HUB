import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { rateLimit } from './rate-limit';

describe('rateLimit utility', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should allow requests under the limit', () => {
        // limit: 2 requests per 1000ms
        const res1 = rateLimit('ip-1', 2, 1000);
        expect(res1.success).toBe(true);
        expect(res1.remaining).toBe(1);

        const res2 = rateLimit('ip-1', 2, 1000);
        expect(res2.success).toBe(true);
        expect(res2.remaining).toBe(0);
    });

    it('should block requests over the limit', () => {
        rateLimit('ip-2', 1, 1000); // 1st allowed
        const res2 = rateLimit('ip-2', 1, 1000); // 2nd blocked

        expect(res2.success).toBe(false);
        expect(res2.remaining).toBe(0);
    });

    it('should reset after the time window expires', () => {
        rateLimit('ip-3', 1, 1000); // Exceed limit
        const blocked = rateLimit('ip-3', 1, 1000);
        expect(blocked.success).toBe(false);

        // Advance time past the 1000ms window
        vi.advanceTimersByTime(1001);

        const allowed = rateLimit('ip-3', 1, 1000);
        expect(allowed.success).toBe(true); // Should work again
        expect(allowed.remaining).toBe(0);
    });
});
