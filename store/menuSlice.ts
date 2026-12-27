import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { TodayMenu } from '@/services/types/api.types';

// Today's menu as Home last loaded it; the Menu list screen reads it so it stays live too.
// clockAhead: how many ms the server's clock was ahead of this phone's when the menu arrived, so countdowns are right
// on a phone with the wrong time.
type MenuState = { menu: TodayMenu | null; clockAhead: number };

const initialState: MenuState = { menu: null, clockAhead: 0 };

const menuSlice = createSlice({
  name: 'menu',
  initialState,
  reducers: {
    setMenu: {
      prepare: (menu: TodayMenu | null) => ({ payload: { menu, clockAhead: menu ? Date.parse(menu.now) - Date.now() : 0 } }),
      reducer: (_state, action: PayloadAction<MenuState>) => action.payload,
    },
  },
});

export const { setMenu } = menuSlice.actions;
export default menuSlice.reducer;
