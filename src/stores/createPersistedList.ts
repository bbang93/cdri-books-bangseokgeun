import { useSyncExternalStore } from 'react';

/**
 * localStorage에 남는 목록 저장소.
 * 브라우저를 다시 켜도 유지되고, 다른 탭에서 바꾼 내용도 바로 따라간다.
 */
export function createPersistedList<T>(key: string, isItem: (value: unknown) => value is T) {
  const listeners = new Set<() => void>();
  /** 마지막으로 읽거나 쓴 저장값. 저장할 수 없는 브라우저에서는 undefined */
  let saved: string | null | undefined = null;
  let items: T[] = [];
  sync();

  /** 저장된 값이 바뀌었으면 다시 읽는다. */
  function sync() {
    if (saved === undefined) return;
    try {
      const latest = localStorage.getItem(key);
      if (latest === saved) return;
      saved = latest;
      items = parse(latest);
    } catch {
      saved = undefined;
    }
  }

  // 저장된 값은 사용자가 고치거나 예전 버전이 남긴 것일 수 있어 모양을 확인하고 쓴다.
  function parse(text: string | null): T[] {
    try {
      const value: unknown = JSON.parse(text ?? '[]');
      return Array.isArray(value) ? value.filter(isItem) : [];
    } catch {
      return [];
    }
  }

  const notify = () => listeners.forEach((listener) => listener());

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== null) return;
    sync();
    notify();
  });

  return {
    update(updater: (items: T[]) => T[]) {
      // 다른 탭이 방금 저장한 내용을 덮어쓰지 않게 최신 값에서 바꾼다.
      sync();
      items = updater(items);
      try {
        const text = JSON.stringify(items);
        localStorage.setItem(key, text);
        saved = text;
      } catch {
        // 저장 공간이 없거나 막혀 있어도 이번 방문 동안은 메모리 값으로 동작한다.
        saved = undefined;
      }
      notify();
    },
    /** 고른 값이 바뀔 때만 다시 그린다. selector는 원시값이나 목록 자체를 돌려줘야 한다. */
    useSelector<S>(selector: (items: T[]) => S): S {
      return useSyncExternalStore(subscribe, () => selector(items));
    },
  };
}
