import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { KAKAO_REST_API_KEY = '' } = loadEnv(mode, process.cwd(), 'KAKAO_');

  // 브라우저는 /api/books 만 부르고, 인증 헤더는 이 프록시가 붙인다.
  // REST API 키가 번들이나 브라우저 네트워크 탭에 드러나지 않는다.
  const proxy = {
    '/api/books': {
      target: 'https://dapi.kakao.com',
      changeOrigin: true,
      rewrite: (path: string) => path.replace('/api/books', '/v3/search/book'),
      headers: { Authorization: `KakaoAK ${KAKAO_REST_API_KEY}`, Cookie: '' },
    },
  };

  return {
    plugins: [react()],
    server: { proxy },
    preview: { proxy },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      restoreMocks: true,
      unstubGlobals: true,
    },
  };
});
