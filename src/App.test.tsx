import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reachListEnd } from './test/intersectionObserver';
import { kakaoBook, mockKakao } from './test/kakaoServer';

/** 모듈을 새로 불러와 브라우저를 다시 켠 상태로 앱을 띄운다. localStorage는 남는다. */
async function openApp(path = '/') {
  cleanup();
  vi.resetModules();
  window.history.replaceState(null, '', path);
  const { App } = await import('./App');
  render(<App />);
  return userEvent.setup();
}

const searchInput = () => screen.getByRole('textbox', { name: '검색어' });
const historyItems = () =>
  within(screen.getByRole('list', { name: '검색 기록' }))
    .getAllByRole('listitem')
    .map((item) => item.textContent);

beforeEach(() => {
  mockKakao([kakaoBook('노르웨이의 숲'), kakaoBook('1Q84')]);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('전체 검색', () => {
  it('처음에는 0건과 빈 결과 안내를 보여 준다', async () => {
    await openApp();

    expect(screen.getByText('총', { exact: false })).toHaveTextContent('총 0건');
    expect(screen.getByText('검색된 결과가 없습니다.')).toBeVisible();
  });

  it('Enter를 누르면 10개씩 검색하고 전체 건수를 보여 준다', async () => {
    const kakao = mockKakao([kakaoBook('노르웨이의 숲')]);
    const user = await openApp();
    await user.type(searchInput(), ' 하루키 {Enter}');

    expect(await screen.findByRole('heading', { name: '노르웨이의 숲' })).toBeVisible();
    expect(screen.getByText('총', { exact: false })).toHaveTextContent('총 1건');
    expect(kakao.lastRequest()).toEqual({ query: '하루키', page: '1', size: '10' });
  });

  it('빈 검색어로는 검색하지 않는다', async () => {
    const kakao = mockKakao([]);
    const user = await openApp();
    const before = kakao.requestCount();
    await user.type(searchInput(), '   {Enter}');

    expect(kakao.requestCount()).toBe(before);
  });

  it('다음 목록을 이어 붙이고, 겹쳐 온 책은 한 번만 보여 준다', async () => {
    const otherEdition = kakaoBook('가', { isbn: '제목만 같은 책' });
    mockKakao([kakaoBook('가'), kakaoBook('나')], [kakaoBook('나'), otherEdition, kakaoBook('다')]);
    const user = await openApp('/?q=책');
    await user.click(await screen.findByRole('button', { name: '더 보기' }));

    await screen.findByRole('heading', { name: '다' });
    const titles = screen.getAllByRole('heading', { level: 2 }).map((node) => node.textContent);
    expect(titles).toEqual(['가', '나', '가', '다']);
    expect(screen.queryByRole('button', { name: '더 보기' })).not.toBeInTheDocument();
  });

  it('끝까지 내리면 다음 목록을 부르고, 실패하면 버튼을 누를 때까지 멈춘다', async () => {
    const kakao = mockKakao([kakaoBook('가')], [kakaoBook('나')], [kakaoBook('다')]);
    await openApp('/?q=책');
    await screen.findByRole('heading', { name: '가' });

    reachListEnd();
    await screen.findByRole('heading', { name: '나' });
    expect(kakao.requestCount()).toBe(2);

    const failing = vi.fn(async () => new Response(null, { status: 400 }));
    vi.stubGlobal('fetch', failing);
    reachListEnd();
    await screen.findByRole('button', { name: '다시 시도' });
    reachListEnd();
    expect(failing).toHaveBeenCalledTimes(1);
  });

  it('API 키가 잘못되면 무엇을 고쳐야 하는지 알린다', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 401 }));
    await openApp('/?q=책');

    expect(await screen.findByText(/KAKAO_REST_API_KEY/)).toBeVisible();
  });

  it('50쪽까지 보면 더 부르지 않고 한도를 알린다', async () => {
    const kakao = mockKakao(...Array.from({ length: 51 }, (_, page) => [kakaoBook(`책 ${page}`)]));
    await openApp('/?q=책');
    for (let page = 1; page < 50; page += 1) {
      await screen.findByRole('heading', { name: `책 ${page - 1}` });
      reachListEnd();
    }

    expect(await screen.findByText(/500권까지/)).toBeVisible();
    expect(screen.queryByRole('button', { name: '더 보기' })).not.toBeInTheDocument();
    expect(kakao.requestCount()).toBe(50);
  });
});

describe('다시 검색하기', () => {
  it('실패한 검색어를 다시 검색하면 새로 요청한다', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 429 }));
    const user = await openApp('/?q=숲');
    await screen.findByRole('button', { name: '다시 시도' });

    mockKakao([kakaoBook('노르웨이의 숲')]);
    await user.type(searchInput(), '{Enter}');
    expect(await screen.findByRole('heading', { name: '노르웨이의 숲' })).toBeVisible();
  });

  it('다음 목록만 받지 못했으면 다시 검색해도 이미 받은 책을 비우지 않는다', async () => {
    mockKakao([kakaoBook('가')], [kakaoBook('나')]);
    const user = await openApp('/?q=책');
    await screen.findByRole('heading', { name: '가' });
    vi.stubGlobal('fetch', async () => new Response(null, { status: 429 }));
    await user.click(screen.getByRole('button', { name: '더 보기' }));
    await screen.findByRole('button', { name: '다시 시도' });

    await user.type(searchInput(), '{Enter}');
    expect(await screen.findByRole('button', { name: '다시 시도' })).toBeVisible();
    expect(screen.getByRole('heading', { name: '가' })).toBeVisible();
  });

  it('응답을 기다리는 중에 다시 눌러도 요청은 한 번만 보낸다', async () => {
    mockKakao([kakaoBook('노르웨이의 숲')]);
    const respond = globalThis.fetch;
    let release = () => {};
    const waiting = new Promise<void>((resolve) => (release = resolve));
    const fetchMock = vi.fn(async (input: string) => {
      await waiting;
      return respond(input);
    });
    vi.stubGlobal('fetch', fetchMock);
    const user = await openApp('/?q=숲');
    await user.type(searchInput(), '{Enter}');
    release();

    await screen.findByRole('heading', { name: '노르웨이의 숲' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('다음 목록을 받지 못한 뒤 다른 탭에 다녀와도 저절로 다시 요청하지 않는다', async () => {
    mockKakao([kakaoBook('가')], [kakaoBook('나')]);
    const user = await openApp('/?q=책');
    await screen.findByRole('heading', { name: '가' });
    const fetchMock = vi.fn(async () => new Response(null, { status: 400 }));
    vi.stubGlobal('fetch', fetchMock);
    await user.click(screen.getByRole('button', { name: '더 보기' }));
    await screen.findByRole('button', { name: '다시 시도' });

    window.dispatchEvent(new Event('visibilitychange'));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('5분이 지난 결과는 같은 검색어를 다시 검색하면 새로 받는다', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const kakao = mockKakao([kakaoBook('노르웨이의 숲')]);
    const user = await openApp('/?q=숲');
    await screen.findByRole('heading', { name: '노르웨이의 숲' });
    await user.type(searchInput(), '{Enter}');
    expect(kakao.requestCount()).toBe(1);

    await vi.advanceTimersByTimeAsync(6 * 60 * 1000);
    await user.type(searchInput(), '{Enter}');
    await waitFor(() => expect(kakao.requestCount()).toBe(2));
  });

  it('전체 검색은 같은 단어로 실패한 상세 검색을 다시 보내지 않는다', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 429 }));
    const user = await openApp('/?q=숲&target=person');
    await screen.findByRole('button', { name: '다시 시도' });

    const kakao = mockKakao([kakaoBook('노르웨이의 숲')]);
    await user.type(searchInput(), '숲{Enter}');
    await screen.findByRole('heading', { name: '노르웨이의 숲' });
    expect(kakao.requestCount()).toBe(1);
  });
});

describe('검색 기록', () => {
  it('최근 8개만 남기고, 브라우저를 다시 켜도 유지된다', async () => {
    let user = await openApp();
    for (const keyword of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '5']) {
      await user.clear(searchInput());
      await user.type(searchInput(), `${keyword}{Enter}`);
    }

    user = await openApp();
    await user.click(searchInput());
    expect(historyItems()).toEqual(['5', '9', '8', '7', '6', '4', '3', '2']);
  });

  it('기록을 눌러 검색하고, X로 하나씩 지운다', async () => {
    localStorage.setItem('cdri-books:search-history', JSON.stringify(['하루키', '숲']));
    const kakao = mockKakao([kakaoBook('1Q84')]);
    const user = await openApp();

    await user.click(searchInput());
    await user.click(screen.getByRole('button', { name: '하루키 검색 기록 삭제' }));
    expect(historyItems()).toEqual(['숲']);

    await user.click(screen.getByRole('button', { name: '숲' }));
    await screen.findByRole('heading', { name: '1Q84' });
    expect(kakao.lastRequest().query).toBe('숲');
    expect(searchInput()).toHaveValue('숲');
  });

  it('Esc로 닫고, 다시 누르면 열린다', async () => {
    localStorage.setItem('cdri-books:search-history', JSON.stringify(['하루키']));
    const user = await openApp();
    await user.click(searchInput());
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('list', { name: '검색 기록' })).not.toBeInTheDocument();

    await user.click(searchInput());
    expect(historyItems()).toEqual(['하루키']);
  });

  it('저장된 값이 깨져 있어도 화면이 뜬다', async () => {
    localStorage.setItem('cdri-books:search-history', '{깨진 값');
    localStorage.setItem(
      'cdri-books:favorites',
      '[null, 1, {"id":"1","title":"숲","price":1,"authors":[]}]',
    );
    await openApp('/favorites');

    expect(screen.getByText('찜한 책이 없습니다.')).toBeVisible();
  });

  it('검색 기록에서 Esc를 누르면 닫히고 입력창으로 돌아간다', async () => {
    localStorage.setItem('cdri-books:search-history', JSON.stringify(['숲']));
    const user = await openApp();
    await user.click(searchInput());
    await user.tab();
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('list', { name: '검색 기록' })).not.toBeInTheDocument();
    expect(searchInput()).toHaveFocus();
  });
});

describe('상세 검색', () => {
  const openPopup = (user: Awaited<ReturnType<typeof openApp>>) =>
    user.click(screen.getByRole('button', { name: '상세검색' }));

  it('고른 조건으로 검색하면 팝업이 닫히고 전체 검색어가 비워진다', async () => {
    const kakao = mockKakao([kakaoBook('노르웨이의 숲')]);
    const user = await openApp('/?q=숲');
    expect(searchInput()).toHaveValue('숲');

    await openPopup(user);
    await user.click(screen.getByRole('combobox', { name: '검색 조건' }));
    await user.click(screen.getByRole('option', { name: '저자명' }));
    await user.type(screen.getByRole('textbox', { name: '상세 검색어' }), '하루키');
    await user.click(screen.getByRole('button', { name: '검색하기' }));

    await waitFor(() =>
      expect(kakao.lastRequest()).toMatchObject({ query: '하루키', target: 'person' }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(searchInput()).toHaveValue('');
    expect(screen.getByRole('button', { name: '상세검색' })).toHaveFocus();
  });

  it('팝업을 연 채 뒤로 가면 입력하던 조건이 남지 않는다', async () => {
    const user = await openApp('/?q=숲');
    await user.clear(searchInput());
    await user.type(searchInput(), '바다{Enter}');
    await openPopup(user);
    await user.type(screen.getByRole('textbox', { name: '상세 검색어' }), '민음사');

    window.history.back();
    await waitFor(() => expect(searchInput()).toHaveValue('숲'));
    expect(screen.getByRole('textbox', { name: '상세 검색어' })).toHaveValue('');
  });

  it('전체 검색을 하면 상세 검색 조건이 초기화된다', async () => {
    const kakao = mockKakao([kakaoBook('노르웨이의 숲')]);
    const user = await openApp('/?q=민음사&target=publisher');
    await openPopup(user);
    expect(screen.getByRole('textbox', { name: '상세 검색어' })).toHaveValue('민음사');

    await user.type(searchInput(), '숲{Enter}');
    await waitFor(() => expect(kakao.lastRequest().query).toBe('숲'));
    expect(kakao.lastRequest()).not.toHaveProperty('target');

    await openPopup(user);
    expect(screen.getByRole('combobox', { name: '검색 조건' })).toHaveTextContent('제목');
    expect(screen.getByRole('textbox', { name: '상세 검색어' })).toHaveValue('');
  });

  it('키보드로 조건을 고르고, Esc는 열린 것부터 하나씩 닫는다', async () => {
    const user = await openApp();
    await openPopup(user);
    const select = screen.getByRole('combobox', { name: '검색 조건' });

    select.focus();
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(select).toHaveTextContent('출판사');

    await user.keyboard('{ArrowDown}{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeVisible();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '상세검색' })).toHaveFocus();
  });

  it('바깥을 누르면 닫힌다', async () => {
    const user = await openApp();
    await openPopup(user);
    await user.click(screen.getByRole('heading', { name: '도서 검색' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('책 목록', () => {
  it('상세보기를 펼치면 소개와 원가·할인가를 보여 준다', async () => {
    const user = await openApp('/?q=숲');
    const [toggle] = await screen.findAllByRole('button', { name: /^상세보기/ });
    await user.click(toggle);

    expect(screen.getByText('노르웨이의 숲 소개…')).toBeVisible();
    expect(screen.getByText('16,000원')).toBeVisible();
    expect(screen.getByText('할인가').nextSibling).toHaveTextContent('13,500원');
    expect(toggle).toHaveFocus();

    await user.click(toggle);
    expect(screen.queryByText('노르웨이의 숲 소개…')).not.toBeInTheDocument();
  });

  it.each([-1, 0, 16000, 17000])(
    '할인가가 없으면(sale_price %i) 원가만 보여 준다',
    async (sale_price) => {
      mockKakao([kakaoBook('숲', { sale_price })]);
      const user = await openApp('/?q=숲');
      await user.click(await screen.findByRole('button', { name: /^상세보기/ }));

      expect(screen.getByText('원가').nextSibling).toHaveTextContent('16,000원');
      expect(screen.queryByText('할인가')).not.toBeInTheDocument();
    },
  );

  it('HTML 기호를 되돌리고, 잘린 소개에는 말줄임표를 붙인다', async () => {
    mockKakao([kakaoBook('A &amp; B', { contents: '&lt;어둠의 저편&gt; 이후 5년 만에 펴낸' })]);
    const user = await openApp('/?q=숲');
    await user.click(await screen.findByRole('button', { name: /^상세보기/ }));

    expect(screen.getByRole('heading', { name: 'A & B' })).toBeVisible();
    expect(screen.getByText('<어둠의 저편> 이후 5년 만에 펴낸…')).toBeVisible();
  });

  it('구매하기는 책의 상세 페이지를 새 탭으로 연다', async () => {
    mockKakao([kakaoBook('숲', { url: 'https://search.daum.net/book/1' })]);
    await openApp('/?q=숲');
    const link = await screen.findByRole('link', { name: /구매하기/ });

    expect(link).toHaveAttribute('href', 'https://search.daum.net/book/1');
    expect(link).toHaveAttribute('target', '_blank');
  });
});

describe('찜하기', () => {
  it('찜한 시점의 정보를 저장해, 다시 켠 뒤 가격이 바뀌어도 그대로 보여 준다', async () => {
    let user = await openApp('/?q=숲');
    await user.click(await screen.findByRole('button', { name: '노르웨이의 숲 찜하기' }));

    mockKakao([kakaoBook('노르웨이의 숲', { sale_price: 9900 })]);
    user = await openApp('/?q=숲');
    const heart = await screen.findByRole('button', { name: '노르웨이의 숲 찜하기' });
    expect(heart).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('9,900원')).toBeVisible();

    await user.click(screen.getByRole('link', { name: '내가 찜한 책' }));
    expect(screen.getByText('13,500원')).toBeVisible();

    await user.click(screen.getByRole('button', { name: '노르웨이의 숲 찜하기' }));
    expect(screen.getByText('찜한 책이 없습니다.')).toBeVisible();
  });

  it('다른 탭에서 먼저 찜한 책을 눌러도 찜이 유지된다', async () => {
    const user = await openApp('/?q=하루키');
    const [heart] = await screen.findAllByRole('button', { name: /찜하기/ });
    await user.click(heart);
    const otherTab = localStorage.getItem('cdri-books:favorites')!;
    await user.click(heart);
    localStorage.setItem('cdri-books:favorites', otherTab);
    await user.click(heart);

    expect(JSON.parse(localStorage.getItem('cdri-books:favorites')!)).toHaveLength(1);
  });

  it('다른 탭이 방금 저장한 찜을 덮어쓰지 않는다', async () => {
    const user = await openApp('/?q=하루키');
    const [first, second] = await screen.findAllByRole('button', { name: /찜하기/ });
    await user.click(first);
    const otherTab = localStorage.getItem('cdri-books:favorites')!;
    await user.click(first);
    // storage 이벤트가 오기 전에 다른 탭이 저장한 상태
    localStorage.setItem('cdri-books:favorites', otherTab);
    await user.click(second);

    expect(JSON.parse(localStorage.getItem('cdri-books:favorites')!)).toHaveLength(2);
  });

  it('다른 탭에서 바꾼 찜을 바로 따라가고, 최근에 찜한 책을 앞에 둔다', async () => {
    const user = await openApp('/?q=하루키');
    const [first, second] = await screen.findAllByRole('button', { name: /찜하기/ });
    await user.click(first);
    await user.click(second);
    await openApp('/favorites');
    const titles = () =>
      screen.queryAllByRole('heading', { level: 2 }).map((node) => node.textContent);
    expect(titles()).toEqual(['1Q84', '노르웨이의 숲']);

    localStorage.setItem('cdri-books:favorites', '[]');
    window.dispatchEvent(new StorageEvent('storage', { key: 'cdri-books:favorites' }));
    expect(await screen.findByText('찜한 책이 없습니다.')).toBeVisible();
  });
});

describe('이달에 태어난 작가', () => {
  const cover = { thumbnail: 'https://example.com/cover.jpg', authors: ['제인 오스틴'] };

  beforeEach(() => {
    vi.setSystemTime(new Date(2026, 11, 28));
  });
  it('같은 작품은 한 권만 보여 주고, 더 보기는 받아 둔 저자명 검색 결과로 이어진다', async () => {
    const kakao = mockKakao([
      kakaoBook('설득(특별판)', cover),
      kakaoBook('설득', cover),
      kakaoBook('엠마 1', cover),
      kakaoBook('엠마 제 2권', cover),
      kakaoBook('엠마2권', cover),
      kakaoBook('엠마 하', cover),
      kakaoBook('다른 작가의 작품', { ...cover, authors: ['한강'] }),
      kakaoBook('표지 없는 책', { ...cover, thumbnail: '' }),
    ]);
    const user = await openApp();

    const section = await screen.findByRole('region', { name: '12월에 태어난 작가, 제인 오스틴' });
    const titles = within(section)
      .getAllByRole('link', { name: /새 탭/ })
      .map((link) => link.firstChild?.textContent);
    expect(titles).toEqual(['설득', '엠마 1']);
    expect(kakao.lastRequest()).toMatchObject({ query: '제인 오스틴', target: 'person' });

    await user.click(within(section).getByRole('link', { name: '작가의 책 더 보기' }));
    expect(await screen.findByRole('heading', { name: '표지 없는 책' })).toBeVisible();
    expect(kakao.requestCount()).toBe(1);
    expect(section).not.toBeInTheDocument();
  });

  it('책을 받지 못하면 빈 안내만 보여 주고, 검색은 그대로 된다', async () => {
    let reject = () => {};
    vi.stubGlobal(
      'fetch',
      () =>
        new Promise((resolve) => {
          reject = () => resolve(new Response(null, { status: 401 }));
        }),
    );
    const user = await openApp();
    await act(async () => reject());

    expect(screen.getByText('검색된 결과가 없습니다.')).toBeVisible();
    expect(screen.queryByRole('region', { name: /태어난 작가/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    mockKakao([kakaoBook('노르웨이의 숲')]);
    await user.type(searchInput(), '숲{Enter}');
    expect(await screen.findByRole('heading', { name: '노르웨이의 숲' })).toBeVisible();
  });
});

describe('포커스와 방문 기록', () => {
  const openFavoritesWithTwoBooks = async () => {
    const user = await openApp('/?q=하루키');
    for (const heart of await screen.findAllByRole('button', { name: /찜하기/ })) {
      await user.click(heart);
    }
    return openApp('/favorites');
  };

  it('같은 검색어를 다시 검색해도 뒤로 가기 한 번에 앞 화면으로 돌아간다', async () => {
    const user = await openApp('/?q=숲');
    await user.type(searchInput(), '속{Enter}');
    await waitFor(() => expect(searchInput()).toHaveValue('숲속'));
    await user.type(searchInput(), '{Enter}');
    window.history.back();

    await waitFor(() => expect(searchInput()).toHaveValue('숲'));
  });

  it('찜 화면에서 찜을 풀면 다음 책의 찜 버튼으로 포커스가 옮겨 간다', async () => {
    const user = await openFavoritesWithTwoBooks();
    const [first, second] = screen.getAllByRole('button', { name: /찜하기/ });
    first.focus();
    await user.keyboard('{Enter}');

    expect(first).not.toBeInTheDocument();
    expect(second).toHaveFocus();
  });

  // 풀린 자리에는 다음 책이 온다. 맨 아래에서는 화면이 당겨져 앞 책이 온다.
  it.each([
    { name: '곧바로 그 자리에 온 다음 책을 누르면 무시한다', order: [0, 1], left: 1 },
    { name: '곧바로 그 자리에 온 앞 책을 누르면 무시한다', order: [1, 0], left: 1 },
    { name: '곧바로 다른 자리의 책을 누르면 그 책도 풀린다', order: [0, 1], moveY: 100, left: 0 },
    { name: '잠시 뒤 같은 자리를 누르면 그 책도 풀린다', order: [0, 1], wait: 350, left: 0 },
  ])('찜을 풀고 $name', async ({ order, moveY = 5, wait = 0, left }) => {
    const user = await openFavoritesWithTwoBooks();
    const hearts = screen.getAllByRole('button', { name: /찜하기/ });
    const clickAt = (target: Element, clientY: number) =>
      user.pointer({ keys: '[MouseLeft]', target, coords: { clientX: 0, clientY } });

    await clickAt(hearts[order[0]], 200);
    await new Promise((resolve) => setTimeout(resolve, wait));
    await clickAt(hearts[order[1]], 200 + moveY);

    expect(screen.queryAllByRole('button', { name: /찜하기/ })).toHaveLength(left);
  });

  it('찜 화면에서 Enter를 누르고 있어도 한 권만 풀린다', async () => {
    const user = await openFavoritesWithTwoBooks();
    screen.getAllByRole('button', { name: /찜하기/ })[0].focus();
    await user.keyboard('{Enter>5/}');

    expect(screen.getAllByRole('button', { name: /찜하기/ })).toHaveLength(1);
  });

  it('검색하면 결과 영역으로 포커스가 옮겨 간다', async () => {
    const user = await openApp();
    await user.type(searchInput(), '숲{Enter}');

    await screen.findByRole('heading', { name: '1Q84' });
    expect(screen.getByRole('region', { name: '도서 검색 결과' })).toHaveFocus();
  });

  it('다음 목록을 다시 받으면 새로 온 첫 책으로 포커스가 옮겨 간다', async () => {
    mockKakao([kakaoBook('가')], [kakaoBook('나')]);
    const user = await openApp('/?q=책');
    const loadPage = globalThis.fetch;
    await screen.findByRole('heading', { name: '가' });
    vi.stubGlobal('fetch', async () => new Response(null, { status: 400 }));
    await user.click(screen.getByRole('button', { name: '더 보기' }));
    const retry = await screen.findByRole('button', { name: '다시 시도' });

    vi.stubGlobal('fetch', loadPage);
    retry.focus();
    await user.keyboard('{Enter}');
    const added = await screen.findByRole('heading', { name: '나' });
    expect(added.closest('li')).toHaveFocus();
  });

  it('펼쳐 둔 책은 뒤로 돌아와도 펼쳐져 있고, 새로 검색하면 접혀 있다', async () => {
    const user = await openApp('/?q=책');
    const toggle = () => screen.findByRole('button', { name: '상세보기, 1Q84' });
    await user.click(await toggle());
    await user.click(screen.getByRole('link', { name: '내가 찜한 책' }));
    await screen.findByText('찜한 책이 없습니다.');

    window.history.back();
    expect(await toggle()).toHaveAttribute('aria-expanded', 'true');

    await user.type(searchInput(), '{Enter}');
    await waitFor(async () => expect(await toggle()).toHaveAttribute('aria-expanded', 'false'));
  });

  it('찜 화면에서 메뉴를 다시 누르면 첫 10권부터 접힌 채로 보여 준다', async () => {
    const books = Array.from({ length: 12 }, (_, index) => ({
      id: String(index),
      title: `책 ${index + 1}`,
      authors: [],
      publisher: '',
      contents: '',
      url: '',
      thumbnail: '',
      price: 0,
      salePrice: null,
    }));
    localStorage.setItem('cdri-books:favorites', JSON.stringify(books));
    const user = await openApp('/favorites');
    await user.click(screen.getByRole('button', { name: '상세보기, 책 1' }));
    await user.click(screen.getByRole('button', { name: '더 보기' }));
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(12);

    await user.click(screen.getByRole('link', { name: '내가 찜한 책' }));
    await waitFor(() => expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(10));
    expect(screen.getByRole('button', { name: '상세보기, 책 1' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });
});
