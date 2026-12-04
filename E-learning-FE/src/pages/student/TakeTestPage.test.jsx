import { describe, expect, it, vi } from 'vitest';
import { Route, MemoryRouter, Routes } from 'react-router-dom';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TakeTestPage from './TakeTestPage';
import * as testService from '@/services/testService';

vi.mock('@/services/testService');
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const TEST_INFO = {
    _id: 't1',
    title: 'Quiz One',
    course: { _id: 'c1', title: 'JS Basics' },
    durationMinutes: 10,
    questionCount: 2,
    status: 'not_started',
};

// What /start returns: questions WITHOUT correct answers.
const SESSION = {
    attemptId: 'a1',
    test: { _id: 't1', title: 'Quiz One', durationMinutes: 10 },
    remainingSeconds: 600,
    questions: [
        { _id: 'q1', questionText: '2 + 2 = ?', options: [{ _id: 'o1', optionText: '3' }, { _id: 'o2', optionText: '4' }] },
        { _id: 'q2', questionText: 'typeof null', options: [{ _id: 'o3', optionText: 'object' }, { _id: 'o4', optionText: 'null' }] },
    ],
};

const renderPage = () =>
    render(
        <MemoryRouter initialEntries={['/tests/t1/take']}>
            <Routes>
                <Route path="/tests/:id/take" element={<TakeTestPage />} />
            </Routes>
        </MemoryRouter>
    );

describe('TakeTestPage', () => {
    it('shows the rules before starting and does not start the timer until clicked', async () => {
        testService.listAvailableTests.mockResolvedValue([TEST_INFO]);
        renderPage();

        expect(await screen.findByText('Before you start')).toBeInTheDocument();
        expect(screen.getByText(/submit this test only once/i)).toBeInTheDocument();
        expect(testService.startTest).not.toHaveBeenCalled();
    });

    it('lets the student answer, submit, and see the backend score', async () => {
        testService.listAvailableTests.mockResolvedValue([TEST_INFO]);
        testService.startTest.mockResolvedValue(SESSION);
        testService.submitTest.mockResolvedValue({ title: 'Quiz One', score: 1, total: 2, percentage: 50 });
        renderPage();

        await userEvent.click(await screen.findByRole('button', { name: /start test/i }));
        expect(await screen.findByText('2 + 2 = ?')).toBeInTheDocument();
        expect(screen.getByLabelText('Time remaining')).toHaveTextContent(/10:00|09:5\d/);

        await userEvent.click(screen.getByLabelText(/4$/));
        await userEvent.click(screen.getByRole('button', { name: /next/i }));
        expect(screen.getByText('typeof null')).toBeInTheDocument();
        expect(screen.getByText('1 of 2 answered')).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: /submit test/i }));
        const dialog = await screen.findByRole('alertdialog');
        expect(within(dialog).getByText(/1 unanswered question/)).toBeInTheDocument();
        await userEvent.click(within(dialog).getByRole('button', { name: /submit test/i }));

        expect(testService.submitTest).toHaveBeenCalledWith('t1', [{ questionId: 'q1', selectedOptionId: 'o2' }]);
        expect(await screen.findByText('Test submitted')).toBeInTheDocument();
        expect(screen.getByText('50%')).toBeInTheDocument();
    });

    it('does not offer the test again once it was submitted', async () => {
        testService.listAvailableTests.mockResolvedValue([{ ...TEST_INFO, status: 'submitted', score: 2, total: 2 }]);
        renderPage();

        expect(await screen.findByText(/already taken this test/i)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /start test/i })).not.toBeInTheDocument();
        expect(testService.startTest).not.toHaveBeenCalled();
    });

    it('shows an error when the student is not enrolled / test unavailable', async () => {
        testService.listAvailableTests.mockResolvedValue([]);
        renderPage();
        expect(await screen.findByText('Test unavailable')).toBeInTheDocument();
    });

    it('shows a clear message if the server says it was already submitted', async () => {
        testService.listAvailableTests.mockResolvedValue([TEST_INFO]);
        testService.startTest.mockResolvedValue(SESSION);
        testService.submitTest.mockRejectedValue({
            response: { status: 409, data: { message: 'You have already submitted this test' } },
        });
        renderPage();

        await userEvent.click(await screen.findByRole('button', { name: /start test/i }));
        await screen.findByText('2 + 2 = ?');
        await userEvent.click(screen.getAllByRole('button', { name: /^submit$/i })[0]);
        await userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: /submit test/i }));

        expect(await screen.findByText('You have already submitted this test')).toBeInTheDocument();
    });
});
