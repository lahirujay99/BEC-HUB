import { describe, it, expect, vi, beforeEach } from 'vitest';
import { requireAuth, requireEditor } from './auth-check';
import * as serverSupabase from '@/utils/supabase/server';

// Mock the dependencies
vi.mock('@/utils/supabase/server', () => ({
    createClient: vi.fn(),
}));

describe('Auth Check Utility', () => {
    let mockSupabase: any;

    beforeEach(() => {
        vi.clearAllMocks();

        // Setup base mock for supabase client
        mockSupabase = {
            auth: {
                getUser: vi.fn(),
            },
            from: vi.fn().mockReturnThis(),
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            single: vi.fn(),
        };

        (serverSupabase.createClient as any).mockResolvedValue(mockSupabase);
    });

    describe('requireAuth', () => {
        it('should pass if user is authenticated', async () => {
            const mockUser = { id: 'user-123' };
            mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });

            const user = await requireAuth();
            expect(user).toEqual(mockUser);
        });

        it('should throw an error if no user is found', async () => {
            mockSupabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: new Error('Auth error') });

            await expect(requireAuth()).rejects.toThrow('Unauthorized: Login required');
        });
    });

    describe('requireEditor', () => {
        it('should pass if user is an editor', async () => {
            const mockUser = { id: 'user-123' };
            mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });
            mockSupabase.single.mockResolvedValue({ data: { role: 'editor' } });

            const user = await requireEditor();
            expect(user).toEqual(mockUser);
        });

        it('should pass if user is a super_admin', async () => {
            const mockUser = { id: 'user-123' };
            mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });
            mockSupabase.single.mockResolvedValue({ data: { role: 'super_admin' } });

            const user = await requireEditor();
            expect(user).toEqual(mockUser);
        });

        it('should throw if user is a laborer', async () => {
            const mockUser = { id: 'user-123' };
            mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });
            mockSupabase.single.mockResolvedValue({ data: { role: 'laborer' } });

            await expect(requireEditor()).rejects.toThrow('Forbidden: Editor access required');
        });
    });
});
