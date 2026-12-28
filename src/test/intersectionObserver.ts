import { act } from '@testing-library/react';

const observing = new Set<FakeIntersectionObserver>();

/** jsdom에 없는 IntersectionObserver. reachListEnd()를 부를 때만 화면에 들어온 것으로 알린다. */
export class FakeIntersectionObserver {
  private readonly callback: (entries: { isIntersecting: boolean }[]) => void;

  constructor(callback: FakeIntersectionObserver['callback']) {
    this.callback = callback;
  }

  observe() {
    observing.add(this);
  }

  disconnect() {
    observing.delete(this);
  }

  enter() {
    this.callback([{ isIntersecting: true }]);
  }
}

/** 목록 끝까지 스크롤한 것처럼 알린다. */
export const reachListEnd = () => act(() => observing.forEach((observer) => observer.enter()));
