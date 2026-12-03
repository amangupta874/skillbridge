import { randomBytes, timingSafeEqual } from 'node:crypto';

export function createState() {
  return randomBytes(32).toString('hex');
}

export function isStateValid(received, expected) {
  if (typeof received !== 'string' || typeof expected !== 'string') return false;
  const receivedBytes = Buffer.from(received);
  const expectedBytes = Buffer.from(expected);
  if (receivedBytes.length !== expectedBytes.length) return false;
  return timingSafeEqual(receivedBytes, expectedBytes);
}
