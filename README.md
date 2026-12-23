<p align="center">
  <img src="public/logo.png" width="120" alt="Desktop Datetime Logo">
</p>

# Desktop Datetime (桌面时钟天气)

[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=flat&logo=tailwind-css&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-v5-3178C6?style=flat&logo=typescript&logoColor=white)

一个现代化、沉浸式且美观的桌面仪表盘应用。它将实时天气可视化、全面的日历系统（包含农历）和可定制的时钟完美融合在一个优雅的界面中。

[在线预览](https://desktop-datetime.imbingo.top/)

![项目预览 1](docs/preview.png)
![项目预览 2](docs/preview2.png)
![项目预览 3](docs/preview3.png)

## ✨ 功能特性

### 🌤️ 沉浸式天气系统
- **天色时钟**: 巨型数字就是一扇窗，里面的天空颜色随太阳高度与当前天气变化，太阳或月亮也在其中移动。
- **动态背景**: 实时渲染的雨、雪、雾、星空背景（关闭省电模式后可用）。
- **丰富的天气场景**: 支持晴天、晴夜、多云、雨、雪、雾、雷暴和大风等多种天气状况。
- **详细预报**: 直观展示当前温度、最高/最低温，以及可视化的未来 7 天天气趋势。
- **智能主题**: 背景、文字与强调色都由当前天色推导，深浅主题也可以跟随日出日落切换。

### 📅 高级日历与时钟
- **农历支持**: 内置农历（阴历）支持，在公历日期旁显示传统农历日期。
- **节气与调休**: 显示节日、节气，以及法定节假日的“休”与“班”。
- **每日宜忌**: 干支、“宜”与“忌”，以及距离下一个节气的天数。
- **日月**: 在本地计算日出日落、昼长与月相；没有定位权限时按时区估算。
- **实时时钟**: 精确到秒的数字时钟，并显示时段与时辰。

### 🎨 优雅的用户体验
- **左右切屏**: 一屏放不下时自动分成多屏，可滑动、点击箭头或圆点、按键盘 ← → 切换。
- **自选内容**: 在设置中选择显示哪些内容并调整顺序，同时预览会分成几屏；“紧凑 / 标准 / 宽松”决定每屏放多少。
- **深色/浅色模式**: 支持深色、浅色，或随日出日落自动切换。
- **响应式布局**: 从 320px 手机（横竖屏）、Surface Go 到超宽与 4K 显示器，按可用空间而不是设备型号排版。
- **全屏体验**: 支持一键切换全屏，打造无干扰的类似 Kiosk 的展示体验。

## 🚀 开发命令

```bash
npm install
npm run dev
npm run lint
npm run build
```

开发时可用 `/weather-preview` 查看任意天气与时刻，例如 `/weather-preview?scene=rain&minute=1024`；加上 `&bare` 隐藏调试控件。

## 🧩 后端与部署

前端和后端由同一个 Cloudflare Worker 提供：`next build` 输出的 `out/` 作为静态资源，`/api/*` 由 `server/` 中的 Hono 应用处理，黄历数据缓存在 D1。`server/` 独立安装依赖，需要 Node.js 22.19 或更高版本。

### 本地开发

`npm run dev` 只启动前端，接口默认使用线上服务。需要调试后端时：

```bash
npm --prefix server install
cp server/.dev.vars.example server/.dev.vars   # 填入自己的密钥，该文件不会被提交
npm --prefix server run db:init                # 首次运行时创建本地数据表
npm run build                                  # Worker 需要 out/ 目录
npm run dev:server                             # http://localhost:8787，包含页面与接口
```

要让 `npm run dev` 连接本地后端，在 `.env.local` 中设置 `NEXT_PUBLIC_API_HOST=http://localhost:8787/api`。

### 接口

| 接口 | 说明 |
| --- | --- |
| `/api/weather/now?location=经度,纬度` | 实时天气 |
| `/api/weather/7day?location=经度,纬度` | 七天预报 |
| `/api/city/lookup?location=经度,纬度` | 城市名称 |
| `/api/date?date=YYYY-MM-DD`、`/api/month?month=YYYY-M`、`/api/today` | 黄历信息 |
| `/api/solar-terms?year=YYYY` | 全年节气 |

### 部署

1. 域名的 DNS 需要托管在 Cloudflare，绑定的域名在 `server/wrangler.jsonc` 的 `routes` 中设置。
2. 首次部署前，在 `server/` 目录中逐个执行 `npx wrangler secret put <名称>`，清单见 `server/.dev.vars.example`。
3. 执行 `npm run deploy`，构建前端并一起发布。

## 📄 许可证

本项目采用 MIT 许可证 - 详情请查看 [LICENSE](LICENSE) 文件。

## Surface Go / 长时间展示

默认开启「省电模式」，保留秒钟、日历和天气数据，关闭全屏天气动画与过渡效果，只保留数字变化时的一次性书写动画。点击右下角的设置按钮，可以关闭「显示秒数」，让时钟每分钟更新一次；所有设置都保存在当前浏览器中。

Surface Go 横屏（1280×853、1200×800 等）默认分成两屏；把“每屏内容”设为“紧凑”，1280×853 可以在一屏内显示全部内容。

- 每秒更新只发生在时钟组件；日历按本地午夜更新。
- 页面隐藏时停止时钟计时器、卸载天气动效并暂停天气轮询；回到前台立即校时。
- 普通模式仍支持动态天气，但只按需要加载对应渲染器，雨雪雾画布像素比限制为 1，并遵循系统「减少动态效果」。
- 天气保持原有的 4 小时刷新间隔，连续失败后的轮询重试有上限。

展示时请使用 `npm run build` 生成的 `out/` 静态站点，通过静态服务器或现有托管服务访问。此项目配置了 `output: 'export'`，无需在 Surface Go 上长期运行 `npm run dev`，也不使用 `next start`。

设备上的对比方法：使用同一浏览器、页面尺寸、屏幕亮度和供电条件，分别运行普通模式与省电模式 15–20 分钟，观察浏览器任务管理器中的 CPU、Windows 中的 GPU 占用及设备温度。再次关闭秒数可比较每分钟更新的效果。本地浏览器验证只能证明刷新与动画工作减少，不能代替 Surface Go 实测的瓦数或温降。
