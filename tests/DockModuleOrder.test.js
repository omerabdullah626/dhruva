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

import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import { test, assertTrue, assertEqual, assertDeepEqual } from './lib/assert.js';
import * as DockModuleOrder from '../src/ui/dock/DockModuleOrder.js';

const {
    orderModuleItems,
    mergeModuleOrder,
    moduleInsertIndex,
    persistModuleOrder,
    customFolderModuleKeys,
    mountModuleKey,
    partitionEndModuleItems,
    overflowSlotIndex: testedOverflowSlotIndex,
} = DockModuleOrder;


function readSource(relativePath) {
    const path = GLib.build_filenamev([GLib.get_current_dir(), relativePath]);
    const [ok, contents] = Gio.File.new_for_path(path).load_contents(null);
    if (!ok) throw new Error(`Could not read ${relativePath}`);
    return new TextDecoder().decode(contents);
}

test('right-partition order follows saved keys and appends newly available modules', () => {
    const items = [
        { key: 'dhruva-desktop-module' },
        { key: 'dhruva-sys-home' },
        { key: 'dhruva-sys-trash' },
    ];
    const ordered = orderModuleItems(items, ['dhruva-sys-trash', 'dhruva-desktop-module']);
    assertDeepEqual(ordered.map(item => item.key), [
        'dhruva-sys-trash',
        'dhruva-desktop-module',
        'dhruva-sys-home',
    ]);
});

test('right-partition reorder keeps hidden overflow modules anchored', () => {
    assertDeepEqual(
        mergeModuleOrder(['a', 'hidden-1', 'b', 'hidden-2', 'c'], ['c', 'a', 'b']),
        ['c', 'a', 'hidden-1', 'b', 'hidden-2']
    );
});

test('right-partition insertion stays inside its group before the following clock', () => {
    const children = ['apps', 'separator', 'module-a', 'module-b', 'clock-separator', 'clock'];
    assertDeepEqual([
        moduleInsertIndex(children, 'module-a', ['module-b'], 0),
        moduleInsertIndex(children, 'module-a', ['module-b'], 1),
        moduleInsertIndex(children, 'module-b', ['module-a'], 0),
        moduleInsertIndex(children, 'module-b', ['module-a'], 1),
    ], [2, 3, 2, 3]);
});

test('right-partition persistence uses the visible order and retains hidden modules', () => {
    assertDeepEqual(
        persistModuleOrder(
            ['a', 'hidden-1', 'b', 'hidden-2', 'c'],
            ['a', 'hidden-1', 'b', 'hidden-2', 'c'],
            ['c', 'a', 'b']
        ),
        ['c', 'a', 'hidden-1', 'b', 'hidden-2']
    );
});

test('right-partition persistence retains temporarily unavailable module identities', () => {
    const saved = persistModuleOrder(['a', 'b'], ['a', 'offline', 'b'], ['b', 'a']);
    assertDeepEqual(saved, ['b', 'a', 'offline']);
    assertDeepEqual(
        orderModuleItems(['a', 'offline', 'b'].map(key => ({ key })), saved).map(item => item.key),
        ['b', 'a', 'offline']
    );
});

test('overflow slot stays before every reorderable right-partition item', () => {
    const overflowSlotIndex = testedOverflowSlotIndex || (items => items.length);
    const withoutSeparator = [
        { key: 'apps', type: 'app' },
        { key: 'grid', type: 'grid', moduleOrderable: true },
        { key: 'folder', type: 'module', moduleOrderable: true },
    ];
    const withSeparator = [
        { key: 'apps', type: 'app' },
        { key: 'dhruva-sep-end', type: 'separator' },
        { key: 'grid', type: 'grid', moduleOrderable: true },
    ];
    assertEqual(overflowSlotIndex(withoutSeparator), 1);
    assertEqual(overflowSlotIndex(withSeparator), 1);
});

test('right-partition order preserves every module across all visible reorder permutations', () => {
    const allKeys = ['a', 'hidden-1', 'b', 'hidden-2', 'c'];
    const permutations = [
        ['a', 'b', 'c'], ['a', 'c', 'b'], ['b', 'a', 'c'],
        ['b', 'c', 'a'], ['c', 'a', 'b'], ['c', 'b', 'a'],
    ];
    for (const visible of permutations) {
        const reordered = persistModuleOrder(allKeys, allKeys, visible);
        assertEqual(reordered.length, allKeys.length);
        assertEqual(new Set(reordered).size, allKeys.length);
        assertDeepEqual([...reordered].sort(), [...allKeys].sort());
    }
});

test('right-partition persistence removes transient minimized-window identities', () => {
    const { transient, persistent } = partitionEndModuleItems([
        { key: 'dhruva-min-17', type: 'minimized' },
        { key: 'dhruva-desktop-module', type: 'desktop' },
    ]);
    assertDeepEqual(transient.map(item => item.key), ['dhruva-min-17']);
    assertDeepEqual(persistent.map(item => item.key), ['dhruva-desktop-module']);
    assertEqual(persistent[0].moduleOrderable, true);
    assertDeepEqual(
        persistModuleOrder(['dhruva-desktop-module'], ['dhruva-min-17', 'dhruva-desktop-module'], ['dhruva-desktop-module']),
        ['dhruva-desktop-module']
    );
});

test('duplicate custom folders receive distinct keys scoped to their identity', () => {
    const other = { path: '/home/user/Other', name: 'Other', icon: 'folder' };
    const duplicate = { path: '/home/user/Study', name: 'Study', icon: 'folder' };
    const withOther = customFolderModuleKeys([other, duplicate, duplicate]);
    const withoutOther = customFolderModuleKeys([duplicate, duplicate]);
    assertEqual(new Set(withOther).size, 3);
    assertDeepEqual(withOther.slice(1), withoutOther);
});

test('duplicate keys cannot collide with a literal custom-folder path suffix', () => {
    const folders = [
        { path: '/A', name: 'One' },
        { path: '/A', name: 'Two' },
        { path: '/A--duplicate-1', name: 'Three' },
    ];
    const keys = customFolderModuleKeys(folders);
    assertEqual(new Set(keys).size, folders.length);
});

test('custom-folder IDs survive edits and new folders get an ID', () => {
    const getId = DockModuleOrder.customFolderIdForEdit || ((_existing, createId) => createId());
    assertEqual(getId({ id: 'stable-id' }, () => 'generated-id'), 'stable-id');
    assertEqual(getId(null, () => 'generated-id'), 'generated-id');
    assertTrue(readSource('src/prefs/ModulesPage.js').includes('customFolderIdForEdit(folderToEdit'));
});

test('right-partition custom-folder and mount keys are stable identities', () => {
    const before = customFolderModuleKeys([
        { path: '/home/user/Study', name: 'Study', icon: 'folder' },
        { path: '/home/user/Linux', name: 'Linux', icon: 'folder' },
    ]);
    const after = customFolderModuleKeys([
        { path: '/home/user/Study', name: 'Learning', icon: 'grad.svg' },
        { path: '/home/user/Linux', name: 'Penguin', icon: 'penguin.svg' },
    ]);
    assertDeepEqual(after, before);
    assertTrue(before[0] !== before[1]);
    assertTrue(mountModuleKey('file:///media/one') !== mountModuleKey('file:///media/two'));
});

test('right-partition items are ordered from persisted module keys', () => {
    const source = readSource('src/ui/dock/DockRenderer.js');
    assertTrue(source.includes('partitionEndModuleItems(endModuleKeys'));
    assertTrue(source.includes('overflowSlotIndex(items)'));
});

test('right-partition drag order has a GSettings key and triggers a dock rebuild', () => {
    const schema = readSource('schemas/org.gnome.shell.extensions.dhruva.gschema.xml');
    const dockUI = readSource('src/ui/dock/DockUI.js');
    assertTrue(schema.includes('<key name="dock-module-order" type="as">'),
        'right-module order must be persisted as a string array');
    assertTrue(dockUI.includes("'dock-module-order'"),
        'changing right-module order must rerender the dock');
});

test('right-partition persistence is wired to the dedicated setting', () => {
    const source = readSource('src/ui/dock/DockUI.js');
    assertTrue(source.includes('persistModuleOrder('),
        'the dock must persist the order produced by the tested helper');
    assertTrue(source.includes("this.settings.set_strv('dock-module-order', nextOrder)"),
        'the right-module order must not be written into pinned app order');
});

test('right-partition module identities use stable folder paths and mount URIs', () => {
    const renderer = readSource('src/ui/dock/DockRenderer.js');
    const modules = readSource('src/ui/modules/SystemFoldersModule.js');
    assertTrue(renderer.includes('mountModuleKey(mount.get_root().get_uri())'));
    assertTrue(renderer.includes('customFolderModuleKeys(customFolders)'));
    assertTrue(modules.includes('mountModuleKey(uri)'));
    assertTrue(modules.includes('customFolderModuleKeys(customFolders)'));
});

test('dock render and applet reorder use the tested lifecycle helper', () => {
    const renderer = readSource('src/ui/dock/DockRenderer.js');
    const reorder = readSource('src/core/panel/AppletReorder.js');
    assertTrue(renderer.includes('shouldDeferDockRender(dockUI)'));
    assertTrue(reorder.includes('beginReorder(this._dockUI)'));
    assertTrue(reorder.includes('finishReorder(this._dockUI, isDropped'));
    assertTrue(reorder.includes('isPrimaryReorderRelease(event.get_button())'));
    assertTrue(reorder.includes('if (!isPrimaryReorderRelease(event.get_button())) return Clutter.EVENT_STOP;'));
});
