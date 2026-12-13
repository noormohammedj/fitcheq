// What a member tab shows if it crashes while drawing (expo-router passes the error and a retry function).
import * as Sentry from '@sentry/react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RouteError } from './RouteError';

const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
test('says something went wrong, logs the error, and Try again calls retry', async () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined), retry = jest.fn().mockResolvedValue(undefined), err = new Error('tab exploded');
  await render(<SafeAreaProvider initialMetrics={frame}><RouteError error={err} retry={retry} /></SafeAreaProvider>);
  expect(screen.getByText('Something went wrong')).toBeTruthy(); expect(screen.getByText('Please refresh the page.')).toBeTruthy();
  expect((Sentry as unknown as { addBreadcrumb: jest.Mock }).addBreadcrumb).toHaveBeenCalledWith(expect.objectContaining({ message: 'ui.screen_crashed', level: 'error', data: expect.objectContaining({ area: 'member' }) }));
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  expect(retry).toHaveBeenCalledTimes(1);
  spy.mockRestore();
});
