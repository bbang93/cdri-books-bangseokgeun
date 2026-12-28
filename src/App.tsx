import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, Navigate } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { ApiError } from './api/searchBooks';
import { Layout } from './components/layout/Layout';
import { FavoritesPage } from './pages/FavoritesPage';
import { SearchPage } from './pages/SearchPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 뒤로 왔을 때 보던 책과 스크롤 위치가 그대로 있도록, 한 시간 동안 두고 저절로 새로 받지 않는다.
      // 'static'이면 다음 목록을 받다 실패한 뒤 다른 탭에 갔다 와도 처음부터 다시 요청하지 않는다.
      staleTime: 'static',
      gcTime: 60 * 60 * 1000,
      // 오프라인이면 요청을 미뤄 두지 않고 바로 실패로 알린다.
      networkMode: 'always',
      // 키 오류·잘못된 요청(4xx)은 다시 보내도 같고, 시간 초과는 이미 오래 기다렸으므로 바로 알린다.
      retry: (count, error) =>
        count < 2 &&
        error.name !== 'TimeoutError' &&
        !(error instanceof ApiError && error.status < 500),
    },
  },
});

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <SearchPage /> },
      { path: '/favorites', element: <FavoritesPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
