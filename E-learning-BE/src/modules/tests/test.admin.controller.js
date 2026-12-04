import asyncHandler from '../../utils/asyncHandler.js';
import * as testService from './test.service.js';

export const create = asyncHandler(async (req, res) => {
    const test = await testService.createTest(req.body, req.user._id);
    res.status(201).json({ success: true, data: { test } });
});

export const list = asyncHandler(async (req, res) => {
    const tests = await testService.listTests(req.query.course);
    res.json({ success: true, count: tests.length, data: { tests } });
});

export const getOne = asyncHandler(async (req, res) => {
    const test = await testService.getTest(req.params.id);
    res.json({ success: true, data: { test } });
});

export const update = asyncHandler(async (req, res) => {
    const test = await testService.updateTest(req.params.id, req.body);
    res.json({ success: true, data: { test } });
});

export const setStatus = asyncHandler(async (req, res) => {
    const test = await testService.setTestStatus(req.params.id, req.body.isActive);
    res.json({ success: true, data: { test } });
});

export const remove = asyncHandler(async (req, res) => {
    await testService.deleteTest(req.params.id);
    res.json({ success: true, message: 'Test deleted' });
});

export const addQuestion = asyncHandler(async (req, res) => {
    const test = await testService.addQuestion(req.params.id, req.body);
    res.status(201).json({ success: true, data: { test } });
});

export const updateQuestion = asyncHandler(async (req, res) => {
    const test = await testService.updateQuestion(req.params.id, req.params.questionId, req.body);
    res.json({ success: true, data: { test } });
});

export const removeQuestion = asyncHandler(async (req, res) => {
    const test = await testService.deleteQuestion(req.params.id, req.params.questionId);
    res.json({ success: true, data: { test } });
});