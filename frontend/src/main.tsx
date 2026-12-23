import React from 'react'
import ReactDOM from 'react-dom/client'
import { ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { HashRouter } from 'react-router-dom'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#1976D2',
          colorBgBase: '#FFFFFF',
          colorTextBase: '#1A202C',
          colorBgContainer: '#FFFFFF',
          colorBorderSecondary: '#E2E8F0',
          borderRadius: 10,
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", Roboto, sans-serif',
        },
        components: {
          Card: {
            colorBgContainer: '#FFFFFF',
            boxShadow: '0 1px 3px 0 rgba(0,0,0,0.06), 0 1px 2px 0 rgba(0,0,0,0.04)',
          },
          Button: {
            primaryShadow: '0 2px 6px rgba(25,118,210,0.25)',
          },
          Tag: {
            lineHeight: 1.8,
          },
        },
      }}
    >
      <HashRouter>
        <App />
      </HashRouter>
    </ConfigProvider>
  </React.StrictMode>,
)