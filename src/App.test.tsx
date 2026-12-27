import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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

describe('전체 검색', () => {
  it('처음에는 빈 결과를 보여 주고 요청을 보내지 않는다', async () => {
    const kakao = mockKakao([]);
    await openApp();

    expect(screen.getByText('검색된 결과가 없습니다.')).toBeVisible();
    expect(kakao.requestCount()).toBe(0);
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
    await user.type(searchInput(), '   {Enter}');

    expect(kakao.requestCount()).toBe(0);
  });

  it('다음 목록을 이어 붙이고, 겹쳐 온 책은 한 번만 보여 준다', async () => {
    mockKakao([kakaoBook('가'), kakaoBook('나')], [kakaoBook('나'), kakaoBook('다')]);
    const user = await openApp('/?q=책');
    await user.click(await screen.findByRole('button', { name: '더 보기' }));

    await screen.findByRole('heading', { name: '다' });
    const titles = screen.getAllByRole('heading', { level: 2 }).map((node) => node.textContent);
    expect(titles).toEqual(['가', '나', '다']);
    expect(screen.queryByRole('button', { name: '더 보기' })).not.toBeInTheDocument();
  });

  it('API 키가 잘못되면 무엇을 고쳐야 하는지 알린다', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 401 }));
    await openApp('/?q=책');

    expect(await screen.findByText(/KAKAO_REST_API_KEY/)).toBeVisible();
  });
});

describe('검색 오류', () => {
  it('실패한 검색어를 다시 검색하면 새로 요청한다', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 429 }));
    const user = await openApp('/?q=숲');
    await screen.findByRole('button', { name: '다시 시도' });

    mockKakao([kakaoBook('노르웨이의 숲')]);
    await user.type(searchInput(), '{Enter}');
    expect(await screen.findByRole('heading', { name: '노르웨이의 숲' })).toBeVisible();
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
});

describe('책 목록', () => {
  it('상세보기를 펼치면 소개와 원가·할인가를 보여 준다', async () => {
    const user = await openApp('/?q=숲');
    const [toggle] = await screen.findAllByRole('button', { name: '상세보기' });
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
      await user.click(await screen.findByRole('button', { name: '상세보기' }));

      expect(screen.getByText('원가').nextSibling).toHaveTextContent('16,000원');
      expect(screen.queryByText('할인가')).not.toBeInTheDocument();
    },
  );

  it('HTML 기호를 되돌리고, 잘린 소개에는 말줄임표를 붙인다', async () => {
    mockKakao([kakaoBook('A &amp; B', { contents: '&lt;어둠의 저편&gt; 이후 5년 만에 펴낸' })]);
    const user = await openApp('/?q=숲');
    await user.click(await screen.findByRole('button', { name: '상세보기' }));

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
});
