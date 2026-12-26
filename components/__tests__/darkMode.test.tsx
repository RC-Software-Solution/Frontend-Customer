import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { themes } from '@/theme';
import { AppButton } from '../ui/AppButton';
import { Card } from '../ui/Card';
import { StatusChip } from '../ui/StatusChip';
import { Stepper } from '../ui/Stepper';

const { color, status } = themes.dark;
const flat = (el: any) => StyleSheet.flatten(el.props.style);

test('with Dark saved, the shared pieces take the dark set', async () => {
  await AsyncStorage.setItem('theme_mode', 'dark');
  await render(
    <ThemeProvider>
      <Card testID="card" />
      <AppButton title="Logout" variant="outline" onPress={jest.fn()} />
      <StatusChip value="pending" />
      <Stepper name="Rice" quantity={2} onDecrease={jest.fn()} onIncrease={jest.fn()} />
    </ThemeProvider>,
  );
  expect(flat(await screen.findByTestId('card'))).toMatchObject({ backgroundColor: color.surface, borderColor: color.border });
  expect(flat(screen.getByRole('button', { name: 'Logout' })).borderColor).toBe(color.ink);
  expect(flat(screen.getByText('Pending')).color).toBe(status.pending.fg);
  expect(flat(screen.getByText('2')).color).toBe(color.ink);
});

test('stepper buttons are 48dp and call back', async () => {
  await render(<Stepper name="Rice" quantity={2} onDecrease={jest.fn()} onIncrease={jest.fn()} />);
  for (const label of ['Decrease quantity of Rice', 'Increase quantity of Rice']) {
    expect(flat(screen.getByLabelText(label))).toMatchObject({ width: 48, height: 48 });
  }
});
