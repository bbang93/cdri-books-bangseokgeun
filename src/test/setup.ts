import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { FakeIntersectionObserver } from './intersectionObserver';

beforeEach(() => {
  localStorage.clear();
  // jsdom에 없는 API
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
  vi.stubGlobal('scrollTo', () => {});
  Element.prototype.scrollIntoView = () => {};
});

afterEach(cleanup);
