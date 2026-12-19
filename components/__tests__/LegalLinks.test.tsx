import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as WebBrowser from 'expo-web-browser';
import { LegalCard, LegalConsent } from '../LegalLinks';

jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(async () => ({ type: 'opened' })) }));

const open = WebBrowser.openBrowserAsync as jest.Mock;
const saved = { ...process.env };

beforeEach(() => {
  jest.clearAllMocks();
  delete process.env.EXPO_PUBLIC_WEB_URL;
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com/api';
});
afterAll(() => {
  process.env = { ...saved };
});

it('the profile card opens the privacy policy and the terms', async () => {
  await render(<LegalCard />);
  await fireEvent.press(screen.getByRole('link', { name: 'Privacy Policy' }));
  expect(open).toHaveBeenLastCalledWith('https://api.example.com/privacy');
  await fireEvent.press(screen.getByRole('link', { name: 'Terms of Service' }));
  expect(open).toHaveBeenLastCalledWith('https://api.example.com/terms');
});

it('the sign-up consent line links both pages', async () => {
  await render(<LegalConsent />);
  expect(screen.getByText(/By creating an account, you agree to our/)).toBeTruthy();
  await fireEvent.press(screen.getByText('Terms of Service'));
  expect(open).toHaveBeenLastCalledWith('https://api.example.com/terms');
  await fireEvent.press(screen.getByText('Privacy Policy'));
  expect(open).toHaveBeenLastCalledWith('https://api.example.com/privacy');
});

it('renders nothing when there is no site to link to', async () => {
  delete process.env.EXPO_PUBLIC_API_URL;
  await render(
    <>
      <LegalCard />
      <LegalConsent />
    </>,
  );
  expect(screen.queryByText('Privacy Policy')).toBeNull();
});
