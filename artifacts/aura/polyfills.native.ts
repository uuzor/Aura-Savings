import 'react-native-get-random-values';
import 'react-native-url-polyfill/auto';

if (typeof global.window === 'undefined') {
  (global as unknown as Record<string, unknown>).window = global;
}

if (typeof global.window.addEventListener !== 'function') {
  const listeners: Record<string, Set<EventListenerOrEventListenerObject>> = {};
  (global.window as unknown as Record<string, unknown>).addEventListener = (
    type: string,
    listener: EventListenerOrEventListenerObject
  ) => {
    if (!listeners[type]) listeners[type] = new Set();
    listeners[type].add(listener);
  };
  (global.window as unknown as Record<string, unknown>).removeEventListener = (
    type: string,
    listener: EventListenerOrEventListenerObject
  ) => {
    listeners[type]?.delete(listener);
  };
  (global.window as unknown as Record<string, unknown>).dispatchEvent = (event: Event) => {
    listeners[event.type]?.forEach((l) => {
      if (typeof l === 'function') l(event);
      else l.handleEvent(event);
    });
    return true;
  };
}
