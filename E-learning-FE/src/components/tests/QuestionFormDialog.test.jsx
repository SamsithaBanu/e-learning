import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import QuestionFormDialog from './QuestionFormDialog';
import * as testService from '@/services/testService';

vi.mock('@/services/testService');
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const setup = () => {
    const onSaved = vi.fn();
    const onOpenChange = vi.fn();
    render(<QuestionFormDialog open onOpenChange={onOpenChange} testId="t1" question={null} onSaved={onSaved} />);
    return { onSaved, onOpenChange };
};

const fillQuestion = async () => {
    await userEvent.type(screen.getByLabelText(/^question/i), 'Which hook manages state?');
    const texts = ['useState', 'useEffect', 'useRef', 'useMemo'];
    for (let i = 0; i < texts.length; i++) {
        await userEvent.type(screen.getByLabelText(`Option ${i + 1} text`), texts[i]);
    }
};

describe('QuestionFormDialog', () => {
    it('starts with 4 empty options and validates required fields', async () => {
        setup();
        expect(screen.getAllByLabelText(/^Option \d text$/)).toHaveLength(4);

        await userEvent.click(screen.getByRole('button', { name: 'Add question' }));
        expect(screen.getByText('Question text is required')).toBeInTheDocument();
        expect(testService.adminAddQuestion).not.toHaveBeenCalled();
    });

    it('requires a correct answer to be marked', async () => {
        setup();
        await fillQuestion();
        await userEvent.click(screen.getByRole('button', { name: 'Add question' }));
        expect(screen.getByText('Mark exactly one option as correct')).toBeInTheDocument();
        expect(testService.adminAddQuestion).not.toHaveBeenCalled();
    });

    it('marking another option moves the correct answer (only one can be correct)', async () => {
        setup();
        await userEvent.click(screen.getByLabelText('Mark option 1 as correct'));
        await userEvent.click(screen.getByLabelText('Mark option 3 as correct'));
        expect(screen.getByLabelText('Mark option 1 as correct')).toHaveAttribute('aria-checked', 'false');
        expect(screen.getByLabelText('Mark option 3 as correct')).toHaveAttribute('aria-checked', 'true');
    });

    it('can add up to 6 options and never remove below 2', async () => {
        setup();
        const add = screen.getByRole('button', { name: /add option/i });
        await userEvent.click(add);
        await userEvent.click(add);
        expect(screen.getAllByLabelText(/^Option \d text$/)).toHaveLength(6);
        expect(add).toBeDisabled();

        for (const i of [6, 5, 4, 3]) await userEvent.click(screen.getByLabelText(`Remove option ${i}`));
        expect(screen.getAllByLabelText(/^Option \d text$/)).toHaveLength(2);
        expect(screen.getByLabelText('Remove option 1')).toBeDisabled();
    });

    it('sends the question with the correct answer to the API', async () => {
        const savedTest = { _id: 't1', questions: [] };
        testService.adminAddQuestion.mockResolvedValue(savedTest);
        const { onSaved, onOpenChange } = setup();

        await fillQuestion();
        await userEvent.click(screen.getByLabelText('Mark option 1 as correct'));
        await userEvent.click(screen.getByRole('button', { name: 'Add question' }));

        expect(testService.adminAddQuestion).toHaveBeenCalledWith('t1', {
            questionText: 'Which hook manages state?',
            options: [
                { optionText: 'useState', isCorrect: true },
                { optionText: 'useEffect', isCorrect: false },
                { optionText: 'useRef', isCorrect: false },
                { optionText: 'useMemo', isCorrect: false },
            ],
        });
        expect(onSaved).toHaveBeenCalledWith(savedTest);
        expect(onOpenChange).toHaveBeenCalledWith(false);
    });
});
