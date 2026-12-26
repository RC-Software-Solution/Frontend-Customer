import React from 'react';
import { render } from '@testing-library/react-native';

const mockFocused = jest.fn();
const mockStatusBar = jest.fn((_props: { style: string }) => null);
jest.mock('expo-router', () => ({ useIsFocused: () => mockFocused() }));
jest.mock('expo-status-bar', () => ({ StatusBar: (p: { style: string }) => mockStatusBar(p) }));
jest.unmock('@/components/ui/PhotoStatusBar');

import { PhotoStatusBar } from '@/components/ui/PhotoStatusBar';

beforeEach(() => jest.clearAllMocks());

test('white status bar while the photo screen is in front', async () => {
  mockFocused.mockReturnValue(true);
  await render(<PhotoStatusBar />);
  expect(mockStatusBar.mock.calls[0][0].style).toBe('light');
});

test('lets go of the status bar when another screen covers it', async () => {
  mockFocused.mockReturnValue(false);
  await render(<PhotoStatusBar />);
  expect(mockStatusBar).not.toHaveBeenCalled();
});
