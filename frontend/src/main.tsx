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
          colorPrimary: '#2B5FD9',
          colorInfo: '#2B5FD9',
          colorSuccess: '#1C7A55',
          colorWarning: '#8F570D',
          colorError: '#C0342B',
          colorBgBase: '#F7F8FA',
          colorBgContainer: '#FFFFFF',
          colorBgLayout: '#F7F8FA',
          colorTextBase: '#1B2230',
          colorTextSecondary: '#5A6472',
          colorBorder: '#E3E6EB',
          colorBorderSecondary: '#E3E6EB',
          borderRadius: 6,
          borderRadiusLG: 8,
          fontSize: 14,
          lineHeight: 1.7,
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", Roboto, sans-serif',
          boxShadow: '0 1px 2px rgba(16,24,40,0.05)',
          boxShadowSecondary: '0 4px 12px -4px rgba(16,24,40,0.08)',
        },
        components: {
          Card: {
            colorBgContainer: '#FFFFFF',
            boxShadow: 'none',
            headerFontSize: 14,
          },
          Button: {
            primaryShadow: 'none',
            defaultShadow: 'none',
            dangerShadow: 'none',
          },
          Tag: {
            lineHeight: 1.6,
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