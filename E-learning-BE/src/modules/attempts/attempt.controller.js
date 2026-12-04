import asyncHandler from '../../utils/asyncHandler.js';
import * as attemptService from './attempt.service.js';

export const listTests = asyncHandler(async (req, res) => {
    const tests = await attemptService.listAvailableTests(req.user._id);
    res.json({ success: true, count: tests.length, data: { tests } });
});

export const start = asyncHandler(async (req, res) => {
    const data = await attemptService.startTest(req.user._id, req.params.id);
    res.json({ success: true, data });
});

export const submit = asyncHandler(async (req, res) => {
    const result = await attemptService.submitTest(req.user._id, req.params.id, req.body.answers);
    res.json({ success: true, data: { result } });
});

export const listResults = asyncHandler(async (req, res) => {
    const results = await attemptService.listMyResults(req.user._id);
    res.json({ success: true, count: results.length, data: { results } });
});

export const getResult = asyncHandler(async (req, res) => {
    const result = await attemptService.getMyResult(req.user._id, req.params.testId);
    res.json({ success: true, data: { result } });
});