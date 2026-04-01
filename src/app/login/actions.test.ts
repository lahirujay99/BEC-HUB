import { describe, it, expect, vi, beforeEach } from 'vitest';
import { login } from './actions';
import * as serverSupabase from '@/utils/supabase/server';
import * as navigation from 'next/navigation';
import * as cache from 'next/cache';

vi.mock('@/utils/supabase/server', () => ({
  createClient: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  redirect: vi.fn(),
}));

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

vi.mock('@/lib/audit', () => ({
  logAuditAction: vi.fn(),
}));

describe('Login Server Action', () => {
    let mockSupabase: any;

    beforeEach(() => {
        vi.clearAllMocks();

        mockSupabase = {
            auth: {
                signInWithPassword: vi.fn(),
                getUser: vi.fn(),
            },
        };

        (serverSupabase.createClient as any).mockResolvedValue(mockSupabase);
    });

    it('should redirect to dashboard on successful login', async () => {
        const formData = new FormData();
        formData.append('email', 'test@example.com');
        formData.append('password', 'password123');

        mockSupabase.auth.signInWithPassword.mockResolvedValue({ error: null });
        mockSupabase.auth.getUser.mockResolvedValue({ data: { user: { id: 'user-123' } } });

        await login(formData);

        expect(mockSupabase.auth.signInWithPassword).toHaveBeenCalledWith({
            email: 'test@example.com',
            password: 'password123',
        });
        expect(cache.revalidatePath).toHaveBeenCalledWith('/', 'layout');
        expect(navigation.redirect).toHaveBeenCalledWith('/dashboard');
    });

    it('should redirect back to login with error URL parameter on failure', async () => {
        const formData = new FormData();
        formData.append('email', 'wrong@example.com');
        formData.append('password', 'wrongpass');

        mockSupabase.auth.signInWithPassword.mockResolvedValue({ error: new Error('Invalid login credentials') });

        await login(formData);

        // Verification that redirect encodes the error message
        expect(navigation.redirect).toHaveBeenCalledWith(
          expect.stringContaining('/login?error=Invalid%20credentials')
        );
        expect(cache.revalidatePath).not.toHaveBeenCalled();
    });
});
