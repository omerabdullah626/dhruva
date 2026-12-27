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

export function orderModuleItems(items, savedOrder) {
    const rank = new Map((savedOrder || []).map((key, index) => [key, index]));
    return items
        .map((item, index) => ({ item, index, rank: rank.has(item.key) ? rank.get(item.key) : Infinity }))
        .sort((a, b) => a.rank - b.rank || a.index - b.index)
        .map(({ item }) => item);
}

export function mergeModuleOrder(fullOrder, visibleOrder) {
    const visible = new Set(visibleOrder);
    const hiddenAfter = new Map();
    let anchor = null;

    for (const key of fullOrder) {
        if (visible.has(key)) {
            anchor = key;
            continue;
        }
        if (!hiddenAfter.has(anchor)) hiddenAfter.set(anchor, []);
        hiddenAfter.get(anchor).push(key);
    }

    const merged = [];
    let pending = hiddenAfter.get(null) || [];
    for (const key of visibleOrder) {
        merged.push(...pending, key);
        pending = hiddenAfter.get(key) || [];
    }
    merged.push(...pending);
    return merged;
}

export function persistModuleOrder(moduleKeys, savedOrder, visibleOrder) {
    const fullOrder = [...new Set(savedOrder || [])]
        .filter(key => !key.startsWith('dhruva-min-'));
    const knownKeys = new Set(fullOrder);
    for (const key of moduleKeys) {
        if (!knownKeys.has(key)) {
            fullOrder.push(key);
            knownKeys.add(key);
        }
    }
    return mergeModuleOrder(fullOrder, visibleOrder);
}

function customFolderIdentity(folder) {
    return folder && folder.id
        ? `id:${folder.id}`
        : `path:${folder && folder.path ? folder.path : '/'}`;
}

export function customFolderModuleKeys(folders) {
    const occurrences = new Map();
    return folders.map(folder => {
        const identity = customFolderIdentity(folder);
        const occurrence = occurrences.get(identity) || 0;
        occurrences.set(identity, occurrence + 1);
        return `dhruva-sys-custom-${encodeURIComponent(JSON.stringify([identity, occurrence]))}`;
    });
}

export function customFolderIdForEdit(existingFolder, createId) {
    if (existingFolder) return existingFolder.id;
    return createId();
}

export function mountModuleKey(uri) {
    return `dhruva-sys-mount-${encodeURIComponent(String(uri || ''))}`;
}

export function partitionEndModuleItems(items) {
    const transient = [];
    const persistent = [];
    for (const item of items) {
        if (item.type === 'minimized') {
            transient.push(item);
        } else {
            item.moduleOrderable = true;
            persistent.push(item);
        }
    }
    return { transient, persistent };
}

export function overflowSlotIndex(items) {
    return items.findIndex(item => item.key === 'dhruva-sep-end' || item.moduleOrderable);
}

export function moduleInsertIndex(children, moving, others, slot) {
    if (!others.length) return -1;

    const targetIndex = slot < others.length
        ? children.indexOf(others[slot])
        : children.indexOf(others[others.length - 1]) + 1;
    const sourceIndex = children.indexOf(moving);
    if (targetIndex < 0 || sourceIndex < 0) return -1;
    return sourceIndex < targetIndex ? targetIndex - 1 : targetIndex;
}
