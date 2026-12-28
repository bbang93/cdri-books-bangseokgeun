import { useState } from 'react';
import { useLocation } from 'react-router';

const visits = new Map<string, unknown>();

/** 뒤로 돌아왔을 때 보던 상태로 시작하는 useState. 값은 방문마다 따로 기억하고, 새로고침하면 지워진다. */
export function useVisitState<T>(name: string, initial: T) {
  const id = `${useLocation().key} ${name}`;
  const read = () => (visits.has(id) ? (visits.get(id) as T) : initial);
  const [state, setState] = useState(() => ({ id, value: read() }));
  // 컴포넌트가 그대로 있는 채 방문만 바뀌면 새 방문의 값을 쓴다.
  const value = state.id === id ? state.value : read();

  const setValue = (next: T) => {
    visits.set(id, next);
    setState({ id, value: next });
  };
  return [value, setValue] as const;
}
