/*
* Dhruva GNOME Extension
* Copyright (C) 2026 NarkAgni
*
* This program is free software: you can redistribute it and/or modify
* it under the terms of the GNU General Public License as published by
* the Free Software Foundation, either version 3 of the License, or
* any later version.
*
* This program is distributed in the hope that it will be useful,
* but WITHOUT ANY WARRANTY; without even the implied warranty of
* MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
* GNU General Public License for more details.
*/

import { test, assertTrue, assertEqual, assertDeepEqual } from './lib/assert.js';
import { beginReorder, finishReorder, shouldDeferDockRender } from '../src/core/panel/ReorderLifecycle.js';
import * as ReorderLifecycle from '../src/core/panel/ReorderLifecycle.js';

function makeDockUI() {
    const renderCalls = [];
    return {
        actor: { _isDragging: false },
        _pendingRender: false,
        renderCalls,
        queueRender(mode, force) { renderCalls.push([mode, force]); },
    };
}

test('reorder lifecycle marks the dock as dragging and defers renders', () => {
    const dockUI = makeDockUI();
    beginReorder(dockUI);
    assertTrue(dockUI.actor._isDragging);
    assertTrue(shouldDeferDockRender(dockUI));
});

test('successful reorder clears dragging, commits, and flushes pending renders', () => {
    const dockUI = makeDockUI();
    const events = [];
    beginReorder(dockUI);
    dockUI._pendingRender = true;

    finishReorder(dockUI, true, () => events.push('saved'));

    assertEqual(dockUI.actor._isDragging, false);
    assertDeepEqual(events, ['saved']);
    assertDeepEqual(dockUI.renderCalls, [['full', true]]);
    assertEqual(shouldDeferDockRender(dockUI), false);
});

test('cancelled reorder clears dragging and still flushes deferred renders', () => {
    const dockUI = makeDockUI();
    const events = [];
    beginReorder(dockUI);
    dockUI._pendingRender = true;

    finishReorder(dockUI, false, () => events.push('saved'));

    assertEqual(dockUI.actor._isDragging, false);
    assertDeepEqual(events, []);
    assertDeepEqual(dockUI.renderCalls, [['full', true]]);
});

test('only primary-button release completes a reorder', () => {
    const isPrimaryRelease = ReorderLifecycle.isPrimaryReorderRelease || (() => true);
    assertEqual(isPrimaryRelease(1), true);
    assertEqual(isPrimaryRelease(3), false);
});

test('render deferral also covers unsettled external drops', () => {
    const dockUI = makeDockUI();
    dockUI._dropSettling = true;
    assertTrue(shouldDeferDockRender(dockUI));
});
