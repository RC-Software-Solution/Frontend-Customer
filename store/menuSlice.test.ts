import reducer, { setMenu } from './menuSlice';
import { TodayMenu } from '@/services/types/api.types';

const HOUR = 60 * 60_000;
const NOW = Date.parse('2026-12-28T01:11:37.000Z');
const menu: TodayMenu = { date: '2026-12-28', now: new Date(NOW).toISOString(), sessions: { breakfast: null, lunch: null, dinner: null } };

const clockAhead = (sentAt: number, receivedAt: number) => {
  jest.spyOn(Date, 'now').mockReturnValue(receivedAt);
  return reducer(undefined, setMenu(menu, sentAt)).clockAhead;
};

afterEach(() => jest.restoreAllMocks());

test.each([
  ['a quick reply on a right clock', -100, 100, 0],
  ['a reply read an hour late because the phone slept', -100, HOUR, 0],
  ['a phone running an hour slow', -HOUR - 100, -HOUR, HOUR],
  ['a phone running an hour fast', HOUR, HOUR + 100, -HOUR],
])('%s', (_name, sent, received, expected) => {
  expect(clockAhead(NOW + sent, NOW + received)).toBe(expected);
});
