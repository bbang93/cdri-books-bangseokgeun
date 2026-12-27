import { useSyncExternalStore } from 'react';

/**
 * localStorage에 남는 목록 저장소.
 * 브라우저를 다시 켜도 유지되고, 다른 탭에서 바꾼 내용도 바로 따라간다.
 */
export function createPersistedList<T>(key: string, isItem: (value: unknown) => value is T) {
  const listeners = new Set<() => void>();
  let items = read();

  // 저장된 값은 사용자가 고치거나 예전 버전이 남긴 것일 수 있어 모양을 확인하고 쓴다.
  function read(): T[] {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
      return Array.isArray(saved) ? saved.filter(isItem) : [];
    } catch {
      return [];
    }
  }

  function publish(next: T[]) {
    items = next;
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) publish(read());
  });

  return {
    update(updater: (items: T[]) => T[]) {
      const next = updater(items);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // 저장 공간이 없거나 막혀 있어도 이번 방문 동안은 메모리 값으로 동작한다.
      }
      publish(next);
    },
    /** 고른 값이 바뀔 때만 다시 그린다. selector는 원시값이나 목록 자체를 돌려줘야 한다. */
    useSelector<S>(selector: (items: T[]) => S): S {
      return useSyncExternalStore(subscribe, () => selector(items));
    },
  };
}
