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

export function beginReorder(dockUI) {
    if (dockUI && dockUI.actor) dockUI.actor._isDragging = true;
}

export function shouldDeferDockRender(dockUI) {
    return Boolean(dockUI && dockUI.actor && dockUI.actor._isDragging) || Boolean(dockUI && dockUI._dropSettling);
}

export function isPrimaryReorderRelease(button) {
    return button === 1;
}

export function finishReorder(dockUI, isDropped, onReorder) {
    if (dockUI && dockUI.actor) dockUI.actor._isDragging = false;
    if (isDropped && onReorder) onReorder();
    if (dockUI && dockUI._pendingRender && dockUI.queueRender) dockUI.queueRender('full', true);
}
