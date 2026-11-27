import { useEffect, useState } from 'react';
import { messageAt } from '@/utils/boardLayout';

/** A message that changes every `seconds`, taking the list in turns. Empty text when the list is empty. */
export function useRotatingMessage(messages: readonly string[], seconds: number): string {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (messages.length <= 1 || seconds <= 0) return;
    const timer = window.setInterval(() => setTick((t) => t + 1), seconds * 1000);
    return () => window.clearInterval(timer);
  }, [messages.length, seconds]);
  return messageAt(messages, tick);
}
