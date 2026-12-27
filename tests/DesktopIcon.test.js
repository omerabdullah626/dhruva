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
*
* You should have received a copy of the GNU General Public License
* along with this program. If not, see <https://www.gnu.org/licenses/>.
*/


import { test, assertEqual } from './lib/assert.js';
import { resolveDesktopIcon } from '../src/ui/modules/DesktopIcon.js';


test('desktop icon: uses a regular custom icon', () => {
    assertEqual(resolveDesktopIcon('/tmp/monkey-launcher.png', true), '/tmp/monkey-launcher.png');
});

test('desktop icon: falls back when the custom icon is not a regular file', () => {
    assertEqual(resolveDesktopIcon('/tmp/monkey-launcher.png', false), 'user-desktop');
});
