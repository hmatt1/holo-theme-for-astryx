'use client';

import {useEffect} from 'react';
import {trackHoloPointer} from './pointer.js';

/** Makes every holo card on the page follow the pointer. Call it once. */
export function useHoloPointer(): void {
  useEffect(() => trackHoloPointer(), []);
}
