import * as Sentry from '@sentry/nextjs';

/**
 * Sets the globally authenticated user for Sentry to attach to all subsequent events.
 */
export function setSentryUser(user: { id: string; email?: string; role?: string }) {
    Sentry.setUser({
        id: user.id,
        email: user.email,
        role: user.role
    });
}

/**
 * Clears the Sentry user context on logout.
 */
export function clearSentryUser() {
    Sentry.setUser(null);
}

/**
 * Adds a custom tag to the current Sentry scope.
 */
export function addSentryTag(key: string, value: string) {
    Sentry.setTag(key, value);
}

/**
 * Helper to capture an exception with explicit project and module context without 
 * having to manually open a scope.
 */
export function captureWithContext(error: unknown, context: { projectId?: string; orgId?: string; module?: string; action?: string }) {
    Sentry.withScope((scope) => {
        if (context.projectId) scope.setTag('project_id', context.projectId);
        if (context.orgId) scope.setTag('org_id', context.orgId);
        if (context.module) scope.setTag('module', context.module);
        if (context.action) scope.setTag('action', context.action);

        Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    });
}
