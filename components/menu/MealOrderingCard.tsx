import React from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import { formatClock, mealLabel, MealType } from '@/services/menu/todayMenu';
import { OrderingCard } from './OrderingCard';

/** The ordering card for one of today's meals, from the menu Home keeps current. Nothing until the menu is loaded. */
export function MealOrderingCard({ meal, browseHint }: { meal: MealType; browseHint?: boolean }) {
  const { menu, clockAhead } = useSelector((state: RootState) => state.menu);
  if (!menu) return null;
  const session = menu.sessions[meal];
  if (!session) return <OrderingCard state="empty" meal={mealLabel(meal)} />;
  return (
    <OrderingCard
      state={session.state}
      meal={mealLabel(meal)}
      opens={formatClock(session.start_time)}
      closes={formatClock(session.end_time)}
      until={Date.parse(session.state === 'open' ? session.closes_at : session.opens_at) - clockAhead}
      browseHint={browseHint}
    />
  );
}
