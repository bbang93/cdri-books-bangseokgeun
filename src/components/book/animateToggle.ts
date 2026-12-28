const TIMING = { duration: 250, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' };

/**
 * 상세보기를 펼치면 표지가 이어져 커지고, 펼치거나 접을 때 아래 책들이 함께 밀린다.
 * 바꾸기 전후의 위치를 재서 그 차이만큼 되돌려 놓은 뒤 제자리로 움직인다.
 * View Transitions는 움직이는 동안 화면 전체의 클릭이 막혀 쓰지 않았다.
 */
export function animateToggle(row: HTMLElement, cover: HTMLElement, update: () => void) {
  // 하트가 표지와 함께 찌그러지지 않게 그림과 하트를 따로 움직인다.
  const coverParts = [...cover.children];
  const rowsBelow = getVisibleRowsBelow(row);
  const partsBefore = coverParts.map((part) => part.getBoundingClientRect());
  const topsBefore = rowsBelow.map((below) => below.getBoundingClientRect().top);
  const scrollBefore = window.scrollY;

  update();

  const canAnimate =
    'animate' in cover && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!canAnimate) return;

  // 움직이는 도중에 다시 누르면 지금 보이는 자리에서 이어 간다.
  for (const element of [...coverParts, ...rowsBelow]) {
    element.getAnimations().forEach((animation) => animation.cancel());
  }
  // 접으면서 화면이 스크롤되면 위치가 한꺼번에 바뀌어 움직임이 오히려 어지럽다.
  if (window.scrollY !== scrollBefore) return;

  const partsAfter = coverParts.map((part) => part.getBoundingClientRect());
  const topsAfter = rowsBelow.map((below) => below.getBoundingClientRect().top);

  coverParts.forEach((part, index) => {
    const before = partsBefore[index];
    const after = partsAfter[index];
    // 접을 때는 표지를 바로 줄인다. 큰 표지에서 줄이면 이미 바뀐 제목을 잠깐 가린다.
    if (after.width <= before.width) return;
    part.animate(
      {
        transformOrigin: ['0 0', '0 0'],
        transform: [
          `translate(${before.x - after.x}px, ${before.y - after.y}px)
           scale(${before.width / after.width}, ${before.height / after.height})`,
          'none',
        ],
      },
      TIMING,
    );
  });
  rowsBelow.forEach((below, index) => {
    below.animate(
      { transform: [`translateY(${topsBefore[index] - topsAfter[index]}px)`, 'none'] },
      TIMING,
    );
  });
}

/** 접었을 때 화면 안으로 올라올 책까지 포함한다. */
function getVisibleRowsBelow(row: HTMLElement) {
  const limit = window.innerHeight + row.offsetHeight;
  const rows: HTMLElement[] = [];
  let next = row.nextElementSibling;
  while (next instanceof HTMLElement && next.getBoundingClientRect().top < limit) {
    rows.push(next);
    next = next.nextElementSibling;
  }
  return rows;
}
