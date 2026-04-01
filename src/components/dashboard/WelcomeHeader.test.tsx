import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WelcomeHeader } from './WelcomeHeader';

// Mock Next.js Link component since we are not in a Next router context
vi.mock('next/link', () => {
    return {
        default: ({ children, href }: any) => {
            return <a href={href}>{children}</a>;
        }
    };
});

describe('WelcomeHeader Component', () => {
    beforeEach(() => {
        // Mock date to consistent Sri Lanka Time for the test 
        // e.g., 2026-04-01T10:00:00.000Z (which is 15:30 SLST, "Good Afternoon")
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-04-01T10:00:00.000Z'));
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('renders greeting and first name correctly', () => {
        render(<WelcomeHeader firstName="Lahiru" />);
        
        // At 15:30 SLST, it should be Good Afternoon
        expect(screen.getByText(/Good Afternoon,/i)).toBeInTheDocument();
        expect(screen.getByText('Lahiru')).toBeInTheDocument();
    });

    it('displays the correct subtitle for standard roles', () => {
        render(<WelcomeHeader firstName="Test" role="auditor" />);
        expect(screen.getByText(/Here's what's happening in your dashboard today./i)).toBeInTheDocument();
    });

    it('displays the operations center subtitle for editors', () => {
        render(<WelcomeHeader firstName="Test" role="editor" />);
        expect(screen.getByText(/Here's what's happening in your operations center today./i)).toBeInTheDocument();
    });

    it('renders quick action buttons', () => {
        render(<WelcomeHeader firstName="Test" role="editor" />);
        
        expect(screen.getByText('All Projects')).toBeInTheDocument();
        expect(screen.getByText('Documents')).toBeInTheDocument();
        expect(screen.getByText('Directory')).toBeInTheDocument();
        
        // Check links
        const link = screen.getByText('All Projects').closest('a');
        expect(link).toHaveAttribute('href', '/dashboard/projects');
    });

    it('renders extra children if provided', () => {
        render(
            <WelcomeHeader firstName="Test">
                <button data-testid="custom-btn">Custom Action</button>
            </WelcomeHeader>
        );
        
        expect(screen.getByTestId('custom-btn')).toBeInTheDocument();
    });
});
