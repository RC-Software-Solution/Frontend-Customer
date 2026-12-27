import React from 'react';
import { StyleSheet, TextInputInstance } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Field } from '../ui/Field';
import { themes } from '@/theme';

const { color } = themes.light;

const border = () => StyleSheet.flatten(screen.getByPlaceholderText('Email').props.style).borderColor;

test('border is the field edge, brand on focus, the field edge again on blur', async () => {
  await render(<Field placeholder="Email" />);
  const input = screen.getByPlaceholderText('Email');
  expect(border()).toBe(color.fieldBorder);
  await fireEvent(input, 'focus');
  expect(border()).toBe(color.brandStrong);
  await fireEvent(input, 'blur');
  expect(border()).toBe(color.fieldBorder);
});

test('error border wins over focus', async () => {
  await render(<Field placeholder="Email" error="x" />);
  await fireEvent(screen.getByPlaceholderText('Email'), 'focus');
  expect(border()).toBe(color.danger);
});

test('caller onFocus/onBlur still fire', async () => {
  const onFocus = jest.fn();
  const onBlur = jest.fn();
  await render(<Field placeholder="Email" onFocus={onFocus} onBlur={onBlur} />);
  const input = screen.getByPlaceholderText('Email');
  await fireEvent(input, 'focus');
  await fireEvent(input, 'blur');
  expect(onFocus).toHaveBeenCalledTimes(1);
  expect(onBlur).toHaveBeenCalledTimes(1);
});

test('password toggle flips its label and is a 48dp target', async () => {
  await render(<Field placeholder="Email" secure />);
  const toggle = screen.getByLabelText('Show password');
  const s = StyleSheet.flatten(toggle.props.style);
  expect(s.width).toBeGreaterThanOrEqual(48);
  expect(s.height).toBeGreaterThanOrEqual(48);
  await fireEvent.press(toggle);
  expect(screen.getByLabelText('Hide password')).toBeTruthy();
});

test('the focus ring is around the input: no width changes, so the text stays put', async () => {
  await render(<Field placeholder="Email" />);
  const input = () => StyleSheet.flatten(screen.getByPlaceholderText('Email').props.style);
  const ring = () => StyleSheet.flatten(screen.getByPlaceholderText('Email').parent!.props.style);
  expect(input()).toMatchObject({ borderWidth: 1, backgroundColor: color.surface });
  expect(ring()).toMatchObject({ borderWidth: 1, borderColor: 'transparent' });
  await fireEvent(screen.getByPlaceholderText('Email'), 'focus');
  expect(input()).toMatchObject({ borderWidth: 1, borderColor: color.brandStrong });
  expect(ring()).toMatchObject({ borderWidth: 1, borderColor: color.brandStrong });
});

test('a ref passed to Field reaches the TextInput', async () => {
  const ref = React.createRef<TextInputInstance>();
  await render(<Field placeholder="Email" ref={ref} />);
  expect(typeof ref.current?.focus).toBe('function');
});

test('the input is announced with its visible label, and keeps it once text is typed', async () => {
  await render(<Field label="Email" placeholder="example@gmail.com" value="a@b.lk" />);
  const input = screen.getByPlaceholderText('example@gmail.com');
  expect(input.props.accessibilityLabel).toBe('Email');
  expect(input.props.accessibilityLabelledBy).toBe(screen.getByText('Email').props.nativeID);
});
