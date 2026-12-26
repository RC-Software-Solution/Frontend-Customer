import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from 'expo-router';

/**
 * White clock and battery for screens whose top edge is a dark photo, in both modes.
 * A screen left behind in the stack stays mounted, so it must let go of the status bar
 * or the cream screen in front of it gets white-on-cream icons.
 */
export function PhotoStatusBar() {
  return useIsFocused() ? <StatusBar style="light" /> : null;
}
