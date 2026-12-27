import React from 'react';
import { act, render, screen } from '@testing-library/react-native';
import { OrderingCard } from '../menu/OrderingCard';

const NOW = Date.parse('2026-12-27T04:06:00Z');
const MIN = 60_000;

beforeEach(() => jest.useFakeTimers({ now: NOW }));
afterEach(() => jest.useRealTimers());

test('before opening: the time, the wait, and that the menu can be browsed', async () => {
  await render(<OrderingCard state="upcoming" meal="Lunch" opens="11:00 AM" closes="1:00 PM" until={NOW + 84 * MIN} browseHint />);
  expect(screen.getByText('Opens at 11:00 AM')).toBeOnTheScreen();
  expect(screen.getByText('Browse the menu until then')).toBeOnTheScreen();
  expect(screen.getByText('in 1 h 24 min')).toBeOnTheScreen();
  expect(screen.getByLabelText('Lunch, Opens at 11:00 AM, in 1 h 24 min, Browse the menu until then')).toBeOnTheScreen();
});

test('while open: the deadline, counting down each minute, with no pill once time is up', async () => {
  await render(<OrderingCard state="open" meal="Lunch" opens="11:00 AM" closes="1:00 PM" until={NOW + 2 * MIN} />);
  expect(screen.getByText('Order before 1:00 PM')).toBeOnTheScreen();
  expect(screen.getByText('2 min left')).toBeOnTheScreen();
  await act(async () => { await jest.advanceTimersByTimeAsync(MIN + 200); });
  expect(screen.getByText('1 min left')).toBeOnTheScreen();
  await act(async () => { await jest.advanceTimersByTimeAsync(MIN); });
  expect(screen.queryByText(/left/)).toBeNull();
});

test('closed and not published: no countdown', async () => {
  const { rerender } = await render(<OrderingCard state="closed" meal="Breakfast" opens="7:00 AM" closes="9:30 AM" />);
  expect(screen.getByText('Closed for today')).toBeOnTheScreen();
  expect(screen.getByText('Ordering ended at 9:30 AM')).toBeOnTheScreen();
  await rerender(<OrderingCard state="empty" meal="Breakfast" />);
  expect(screen.getByText('No breakfast menu today')).toBeOnTheScreen();
});
