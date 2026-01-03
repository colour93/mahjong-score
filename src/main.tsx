import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import './index.css'

// 导入自动生成的路由树
// 注意：在实际开发中，这个文件由 @tanstack/router-plugin 自动生成
// @ts-ignore
import { routeTree } from './routeTree.gen'

// 创建路由实例
const router = createRouter({ routeTree })

// 注册路由实例以获得类型安全
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

const rootElement = document.getElementById('root')!
if (!rootElement.innerHTML) {
  const root = createRoot(rootElement)
  root.render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  )
}
