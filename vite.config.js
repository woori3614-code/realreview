// 이 파일이 하는 일: Vite 빌드 설정과 PWA(홈 화면에 추가) 설정.
// 앱 이름은 전달서 11장에 따라 아직 임시값이다.
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: '리얼후기',
        short_name: '리얼후기',
        lang: 'ko',
        theme_color: '#0F766E',
        background_color: '#F7F7F5',
        display: 'standalone',
        start_url: '/',
        icons: [{ src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
    }),
  ],
})
