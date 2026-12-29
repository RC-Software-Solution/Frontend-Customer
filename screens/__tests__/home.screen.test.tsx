import React from 'react';
import { Alert } from 'react-native';
import { Provider } from 'react-redux';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import HomeScreen from '../homeTab/home/home.screen';
import { AuthProvider } from '@/services';
import { store } from '@/store';
import { addToCart, clearCart } from '@/store/cartSlice';
import { setMenu } from '@/store/menuSlice';
import { authService, menuService } from '@/services/instances';
import { TodayMenu, TodaySession } from '@/services/types/api.types';

jest.mock('@/services/instances', () => ({
  authService: {
    isAuthenticated: jest.fn(),
    getRefreshToken: jest.fn(),
    refreshAccessToken: jest.fn(),
    getCurrentUser: jest.fn(),
    login: jest.fn(),
    logout: jest.fn(),
    deleteAccount: jest.fn(),
  },
  orderService: {},
  menuService: { getTodaysMenu: jest.fn() },
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn() }, useIsFocused: () => true }));

const auth = authService as jest.Mocked<typeof authService>;
const menuSvc = menuService as jest.Mocked<typeof menuService>;

const food = (id: number, name: string, meal_type: 'veg' | 'non-veg') =>
  ({ id, name, description: `${name} desc`, price: '300', meal_type, image_url: undefined, created_at: '', updated_at: '' }) as any;

const session = (meal_time: TodaySession['meal_time'], state: TodaySession['state'], over: Partial<TodaySession> = {}): TodaySession => ({
  id: 10,
  date: '2026-10-11',
  meal_time,
  start_time: '06:00:00',
  end_time: '09:30:00',
  state,
  opens_at: '2026-10-11T00:30:00.000Z',
  closes_at: '2026-10-11T04:00:00.000Z',
  items: [
    { id: 1, food_item_id: 1, available_quantity: 5, foodItem: food(1, 'String Hoppers', 'veg') },
    { id: 2, food_item_id: 2, available_quantity: 5, foodItem: food(2, 'Egg Hoppers', 'non-veg') },
  ],
  ...over,
});

const menu = (sessions: Partial<TodayMenu['sessions']>, now = '2026-10-11T02:00:00.000Z'): TodayMenu => ({
  date: '2026-10-11',
  now,
  sessions: { breakfast: null, lunch: null, dinner: null, ...sessions },
});

const mount = async (m: TodayMenu) => {
  menuSvc.getTodaysMenu.mockResolvedValue(m);
  await render(
    <Provider store={store}>
      <AuthProvider>
        <HomeScreen />
      </AuthProvider>
    </Provider>,
  );
  await screen.findByText('RC Caterings');
};

const openTab = async (name: string) => fireEvent.press(screen.getByText(name));
const selected = (name: RegExp) => screen.getByRole('button', { name }).props.accessibilityState.selected;

beforeEach(() => {
  jest.clearAllMocks();
  store.dispatch(clearCart());
  store.dispatch(setMenu(null));
  auth.isAuthenticated.mockResolvedValue(true);
  auth.getRefreshToken.mockResolvedValue(null);
  auth.getCurrentUser.mockResolvedValue({ id: 'u1', role: 'customer' } as any);
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("today's tabs", () => {
  it('only the open meal has a dot, the times are not repeated in the tabs, and Home starts on the open meal', async () => {
    await mount(menu({
      breakfast: session('breakfast', 'closed'),
      lunch: session('lunch', 'open', { start_time: '11:00:00', end_time: '14:00:00' }),
      dinner: session('dinner', 'upcoming', { start_time: '18:00:00', end_time: '21:30:00' }),
    }));
    expect(screen.getByTestId('open-lunch')).toBeTruthy();
    expect(screen.queryByTestId('open-breakfast')).toBeNull();
    expect(screen.queryByTestId('open-dinner')).toBeNull();
    expect(screen.queryByText(/6:00 PM/)).toBeNull();
    expect(selected(/^Lunch, open now$/)).toBe(true);
    expect(screen.getByText('Order before 2:00 PM')).toBeTruthy();
  });

  it('a refresh does not move the customer off the meal they chose', async () => {
    const { AppState } = require('react-native');
    const listeners: Array<(state: string) => void> = [];
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, cb: (s: string) => void) => {
      listeners.push(cb);
      return { remove() {} };
    }) as any);
    await mount(menu({ breakfast: session('breakfast', 'open'), dinner: session('dinner', 'upcoming') }));
    await openTab('Dinner');
    await act(async () => listeners.forEach((l) => l('active')));
    expect(menuSvc.getTodaysMenu).toHaveBeenCalledTimes(2);
    expect(selected(/^Dinner$/)).toBe(true);
  });

  it("counts down on the server's clock, whatever the phone's says", async () => {
    await mount(menu({ breakfast: session('breakfast', 'open') })); // now 02:00Z, closes 04:00Z
    expect(screen.getByText('2 h left')).toBeTruthy();
  });

  it('an unpublished meal shows an empty tab with a message, and no menu sections', async () => {
    // Sunday/Monday: lunch is published for today, breakfast is not
    await mount(menu({ lunch: session('lunch', 'open') }));
    await openTab('Breakfast');
    expect(screen.getByText('No breakfast menu today')).toBeTruthy();
    expect(screen.queryByText('Choose your preference')).toBeNull();
    expect(screen.queryByLabelText('Open Vegetarian Items')).toBeNull();
  });

  it('an open session says so and shows its dish counts', async () => {
    await mount(menu({ breakfast: session('breakfast', 'open') }));
    expect(screen.getByText('Open now')).toBeTruthy();
    expect(screen.getByLabelText('Open Vegetarian Items')).toBeTruthy();
    expect(screen.getAllByText('1 item')).toHaveLength(2); // the count pills: 1 veg, 1 non-veg
  });

  it('an upcoming session explains when it opens and still lists its items', async () => {
    await mount(menu({ dinner: session('dinner', 'upcoming', { start_time: '18:00:00' }) }));
    await openTab('Dinner');
    expect(screen.getByText('Opens at 6:00 PM')).toBeTruthy();
    expect(screen.getByLabelText('Open Vegetarian Items')).toBeTruthy();
    expect(screen.getAllByText('1 item')).toHaveLength(2);
  });

  it('a closed session explains when it closed', async () => {
    await mount(menu({ breakfast: session('breakfast', 'closed', { end_time: '09:30:00' }) }));
    expect(screen.getByText('Ordering ended at 9:30 AM')).toBeTruthy();
  });

  it('switching tabs switches the card', async () => {
    await mount(menu({
      breakfast: session('breakfast', 'closed'),
      dinner: session('dinner', 'upcoming', { start_time: '18:00:00' }),
    }));
    await openTab('Breakfast');
    expect(screen.getByText('Closed for today')).toBeTruthy();
    await openTab('Dinner');
    expect(screen.queryByText('Closed for today')).toBeNull();
    expect(screen.getByText('Opens at 6:00 PM')).toBeTruthy();
  });
});

describe('ordering from a tab', () => {
  it('a banner opens the Menu list for the active meal and that kind', async () => {
    await mount(menu({ breakfast: session('breakfast', 'closed'), dinner: session('dinner', 'open') }));
    await openTab('Dinner');
    await fireEvent.press(screen.getByLabelText('Open Non-Vegetarian Items'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/(routes)/menu', params: { meal: 'dinner', kind: 'nonveg' } });
    await fireEvent.press(screen.getByLabelText('Open Vegetarian Items'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/(routes)/menu', params: { meal: 'dinner', kind: 'veg' } });
  });

  it('each banner carries a count pill of its dishes', async () => {
    const two = session('breakfast', 'open');
    two.items.push({ id: 3, food_item_id: 3, available_quantity: 5, foodItem: food(3, 'Milk Rice', 'veg') });
    await mount(menu({ breakfast: two }));
    expect(screen.getByText('2 items')).toBeTruthy();
    expect(screen.getByText('1 item')).toBeTruthy();
  });

  it('the cart button shows the cart quantity as a badge and opens the cart', async () => {
    await mount(menu({ breakfast: session('breakfast', 'open') }));
    expect(screen.getByLabelText('View cart')).toBeTruthy(); // no badge while empty
    await act(async () => {
      store.dispatch(addToCart({ id: '1', name: 'String Hoppers', price: 300, quantity: 3, meal_type: 'veg', meal_time: 'breakfast', description: '' }));
    });
    expect(screen.getByLabelText('View cart, 3 items')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('View cart, 3 items'));
    expect(router.push).toHaveBeenCalledWith('/(routes)/cart');
  });

  it('returning to the app refreshes the menu, which the Menu list reads from the store', async () => {
    const { AppState } = require('react-native');
    const listeners: Array<(state: string) => void> = [];
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, cb: (s: string) => void) => {
      listeners.push(cb);
      return { remove() {} };
    }) as any);

    await mount(menu({ breakfast: session('breakfast', 'open') }));
    expect(store.getState().menu.menu?.sessions.breakfast?.state).toBe('open');

    // the window closes while the app is in the background; coming back refreshes the menu
    menuSvc.getTodaysMenu.mockResolvedValue(menu({ breakfast: session('breakfast', 'closed') }));
    await act(async () => listeners.forEach((l) => l('active')));
    expect(await screen.findByText('Closed for today')).toBeTruthy();
    expect(store.getState().menu.menu?.sessions.breakfast?.state).toBe('closed');
  });
});

describe('keeping the screen current', () => {
  it('reloads at the moment an upcoming session opens', async () => {
    const now = '2026-10-11T00:00:00.000Z';
    jest.useFakeTimers({ now: Date.parse(now) });
    const opens = '2026-10-11T00:00:30.000Z'; // 30 s later
    menuSvc.getTodaysMenu.mockResolvedValue(
      menu({ breakfast: session('breakfast', 'upcoming', { opens_at: opens, closes_at: '2026-10-11T04:00:00.000Z' }) }, now),
    );
    await render(
      <Provider store={store}>
        <AuthProvider>
          <HomeScreen />
        </AuthProvider>
      </Provider>,
    );
    await screen.findByText('RC Caterings');
    expect(menuSvc.getTodaysMenu).toHaveBeenCalledTimes(1);

    menuSvc.getTodaysMenu.mockResolvedValue(
      menu({ breakfast: session('breakfast', 'open', { opens_at: opens }) }, '2026-10-11T00:00:31.000Z'),
    );
    await act(async () => {
      await jest.advanceTimersByTimeAsync(31_500); // 30 s to open + 1 s grace
    });

    expect(menuSvc.getTodaysMenu).toHaveBeenCalledTimes(2);
    expect(await screen.findByText('Open now')).toBeTruthy();
  });
});

describe('a reply held up while the phone slept', () => {
  it('counts down to the real closing time, and refreshes then', async () => {
    jest.useFakeTimers({ now: Date.parse('2026-10-11T02:00:00.000Z') }); // 2 h before breakfast closes
    const made = menu({ breakfast: session('breakfast', 'open') }, '2026-10-11T02:00:00.000Z');
    menuSvc.getTodaysMenu.mockImplementationOnce(async () => {
      jest.setSystemTime(Date.parse('2026-10-11T03:00:00.000Z')); // an hour passes before the reply is read
      return made;
    });
    await render(
      <Provider store={store}>
        <AuthProvider>
          <HomeScreen />
        </AuthProvider>
      </Provider>,
    );
    expect(await screen.findByText('1 h left')).toBeTruthy();

    menuSvc.getTodaysMenu.mockResolvedValue(menu({ breakfast: session('breakfast', 'closed') }, '2026-10-11T04:00:01.000Z'));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(60 * 60_000 + 1_500);
    });
    expect(await screen.findByText('Closed for today')).toBeTruthy();
  });
});

describe('when the server and phone clocks disagree', () => {
  const HOUR = 60 * 60_000;
  const start = Date.parse('2026-10-11T03:00:00.000Z'); // 1 h before breakfast closes
  const at = (offset: number) => async () => menu({ breakfast: session('breakfast', 'open') }, new Date(Date.now() + offset).toISOString());
  const open = () =>
    render(
      <Provider store={store}>
        <AuthProvider>
          <HomeScreen />
        </AuthProvider>
      </Provider>,
    );
  const wait = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });

  it('asks again, so a server clock that was an hour behind for a moment does not stay on screen', async () => {
    jest.useFakeTimers({ now: start });
    menuSvc.getTodaysMenu.mockImplementationOnce(at(-HOUR)).mockImplementation(at(0));
    await open();
    expect(await screen.findByText('2 h left')).toBeTruthy();
    await wait(5_100);
    expect(screen.getByText('1 h left')).toBeTruthy();
  });

  it('believes a second reading that agrees: a phone an hour fast is corrected, and not asked about forever', async () => {
    jest.useFakeTimers({ now: start + HOUR });
    menuSvc.getTodaysMenu.mockImplementation(at(-HOUR));
    await open();
    expect(await screen.findByText('1 h left')).toBeTruthy();
    await wait(60_200);
    expect(screen.getByText('59 min left')).toBeTruthy();
    expect(menuSvc.getTodaysMenu).toHaveBeenCalledTimes(2);
  });
});

describe('edge cases', () => {
  it('asks a logged-out user to log in', async () => {
    auth.isAuthenticated.mockResolvedValue(false);
    auth.getCurrentUser.mockResolvedValue(null);
    await render(
      <Provider store={store}>
        <AuthProvider>
          <HomeScreen />
        </AuthProvider>
      </Provider>,
    );
    expect(await screen.findByText('Please log in to view menu items')).toBeTruthy();
    expect(menuSvc.getTodaysMenu).not.toHaveBeenCalled();
  });

  it('tells the user when the first load fails', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    menuSvc.getTodaysMenu.mockRejectedValue(new Error('offline'));
    await render(
      <Provider store={store}>
        <AuthProvider>
          <HomeScreen />
        </AuthProvider>
      </Provider>,
    );
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Error', expect.stringMatching(/failed to load menu/i)));
  });
});
