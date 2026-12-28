import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { TodayMenu } from '@/services/types/api.types';

// Today's menu as Home last loaded it; the Menu list screen reads it so it stays live too.
// clockAhead: how many ms the server's clock is ahead of this phone's, so countdowns are right on a phone with the wrong time.
type MenuState = { menu: TodayMenu | null; clockAhead: number };

const initialState: MenuState = { menu: null, clockAhead: 0 };

/**
 * The server stamps its reply somewhere between the request leaving and the reply arriving. A stamp inside that span
 * says nothing is wrong with this phone's clock, however long the reply took (the phone may have slept in between);
 * only the part outside it is a clock difference.
 */
const clockDifference = (serverNow: number, sentAt: number, receivedAt: number): number =>
  serverNow > receivedAt ? serverNow - receivedAt : Math.min(serverNow - sentAt, 0);

const menuSlice = createSlice({
  name: 'menu',
  initialState,
  reducers: {
    setMenu: {
      /** sentAt: this phone's time when the menu was requested */
      prepare: (menu: TodayMenu | null, sentAt: number = Date.now()) => ({
        payload: { menu, clockAhead: menu ? clockDifference(Date.parse(menu.now), sentAt, Date.now()) : 0 },
      }),
      reducer: (_state, action: PayloadAction<MenuState>) => action.payload,
    },
  },
});

export const { setMenu } = menuSlice.actions;
export default menuSlice.reducer;
