import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import store from './store'
import api from './api'
import { installBrowserMock } from './mock/browserMock'

// Vant 按需引入：模板组件由 unplugin-vue-components + VantResolver 自动注册与注入样式；
// 函数式组件（Toast / Dialog）样式在此手动引入。
import 'vant/es/toast/style'
import 'vant/es/dialog/style'

// 导入全局样式
import './assets/styles/global.css'
import './assets/styles/theme.css'

// 静态托管演示：启用浏览器内 mock，无需 Node 后端
// 本机连真实后端时，可设 VUE_APP_USE_MOCK=0
if (process.env.VUE_APP_USE_MOCK !== '0') {
  installBrowserMock(api)
}

const app = createApp(App)

app.use(store)
app.use(router)
app.mount('#app')

