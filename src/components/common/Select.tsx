import { type KeyboardEvent, useId, useRef, useState } from 'react';
import { useDismiss } from '../../hooks/useDismiss';
import { ChevronIcon } from './icons';
import styles from './Select.module.css';

type Option<V extends string> = { value: V; label: string };

type SelectProps<V extends string> = {
  label: string;
  value: V;
  options: readonly Option<V>[];
  onChange: (value: V) => void;
};

/** 시안처럼 고른 값은 버튼에, 나머지 값만 목록에 보여 준다. */
export function Select<V extends string>({ label, value, options, onChange }: SelectProps<V>) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const close = () => setIsOpen(false);
  useDismiss(rootRef, isOpen, close);

  const selected = options.find((option) => option.value === value);
  const others = options.filter((option) => option.value !== value);

  const toggle = () => {
    setActiveIndex(0);
    setIsOpen(!isOpen);
  };

  const choose = (next: V) => {
    onChange(next);
    close();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Tab') close();
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) return toggle();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((activeIndex + step + others.length) % (others.length || 1));
    }
    if (!isOpen) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const active = others.at(activeIndex);
      if (active) choose(active.value);
    }
    if (event.key === 'Escape') {
      // 바깥 팝업까지 함께 닫히지 않게 한다.
      event.stopPropagation();
      close();
    }
  };

  return (
    <div ref={rootRef} className={styles.root}>
      <button
        type="button"
        role="combobox"
        aria-label={label}
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-activedescendant={isOpen ? `${listId}-${activeIndex}` : undefined}
        className={styles.trigger}
        onClick={(event) => {
          // Safari는 버튼을 눌러도 포커스를 주지 않아 직접 준다.
          event.currentTarget.focus();
          toggle();
        }}
        onKeyDown={handleKeyDown}
      >
        {selected?.label}
        <ChevronIcon className={styles.chevron} />
      </button>
      {isOpen && (
        <ul id={listId} role="listbox" aria-label={label} className={styles.list}>
          {others.map((option, index) => (
            <li
              key={option.value}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              className={styles.option}
              onPointerEnter={() => setActiveIndex(index)}
              // 포커스를 버튼에 남겨 키보드 조작이 이어지게 한다.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(option.value)}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
