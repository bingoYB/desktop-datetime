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
- **选择城市** 支持自动定位，也可以按名称搜索并记住手动选择的城市。
- **天色时钟**: 巨型数字就是一扇窗，里面的天空颜色随太阳高度与当前天气变化，太阳或月亮也在其中移动。
- **动态背景**: 实时渲染的雨、雪、雾、星空背景（关闭省电模式后可用）。
- **丰富的天气场景**: 支持晴天、晴夜、多云、雨、雪、雾、雷暴和大风等多种天气状况。
- **详细预报**: 直观展示当前温度、最高/最低温，以及可视化的未来 7 天天气趋势。
- **智能主题**: 背景、文字与强调色都由当前天色推导，深浅主题也可以跟随日出日落切换。

### 📅 高级日历与时钟
- **农历支持**: 内置农历（阴历）支持，在公历日期旁显示传统农历日期。
- **节气与调休**: 显示节日、节气，以及法定节假日的“休”与“班”。
- **每日宜忌**: 干支、“宜”与“忌”，以及距离下一个节气的天数。
- **日月**: 日出日落、昼长、太阳轨迹与月相；没有定位也未选择城市时按设备时区估算。
- **实时时钟**: 精确到秒的数字时钟，并显示时段与时辰。

### 🎨 优雅的用户体验
- **左右切屏**: 一屏放不下时自动分成多屏，可滑动、点击箭头或圆点、按键盘 ← → 切换。
- **自选内容**: 在设置中选择显示哪些内容并调整顺序，同时预览会分成几屏；“紧凑 / 标准 / 宽松”决定每屏放多少。
- **深色/浅色模式**: 支持深色、浅色，或随日出日落自动切换。
- **响应式布局**: 从 320px 手机（横竖屏）、Surface Go 到超宽与 4K 显示器，按可用空间而不是设备型号排版。
- **全屏体验**: 支持一键切换全屏，打造无干扰的类似 Kiosk 的展示体验。

### 选择天气城市

允许定位可查看当地天气，也可以点击天气面板上的城市名或「选择城市」，在搜索结果中按地区选中城市。保存后，重新打开页面无需再授权定位。

- 在「显示设置 → 天气城市」也能切换城市或恢复自动定位。
- 天气、日出日落和天色跟随所选城市。时钟、月历和黄历保持设备日期与时间。

## 🚀 本地开发

需要 Node.js 22.19 或更高版本（推荐版本见 [.node-version](.node-version)）。

```bash
npm install
npm run dev     # http://localhost:3000
```

应用在浏览器里直接请求天气和地名，无需后端、数据库或 API 密钥。

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动前端开发服务器 |
| `npm run lint` | 运行 ESLint |
| `npm test` | 离线验证天气转换、城市查询与异常处理 |
| `npm run build` | 构建静态站点到 `out/` |
| `npm run dev:server` | 用 Wrangler 在本地预览 `out/` |
| `npm run deploy` | 构建并发布到原 Cloudflare Worker |

项目配置了 `output: 'export'`，构建结果是纯静态文件。预览时先安装下文所列的 Wrangler 依赖并运行 `npm run build`，再运行 `npm run dev:server`，也可以直接用静态服务器托管 `out/`。

开发时可用 `/weather-preview` 查看任意天气与时刻，例如 `/weather-preview?scene=rain&minute=1024`；加上 `&bare` 隐藏调试控件。

## 🌦️ 数据来源与隐私

| 功能 | 数据来源 | 发送的数据 |
| --- | --- | --- |
| 当前天气与七天预报 | [Open-Meteo Forecast](https://open-meteo.com/en/docs) | 经纬度，保留两位小数 |
| 手动搜索城市 | [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api) 和 [GeoNames](https://www.geonames.org/) | 搜索词 |
| 自动定位后的地名 | [Photon](https://github.com/komoot/photon) 和 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) | 经纬度，保留两位小数 |
| 农历、节气、宜忌、调休、日月 | 浏览器本地计算 | 无 |

城市选择、最近的天气和自动定位地名保存在当前浏览器的 `localStorage`。自动定位依赖浏览器权限，需要 HTTPS 或 localhost。相同坐标优先使用已缓存的地名，天气刷新时不重复反查。地名查询失败时显示「当前位置」，不影响天气。Photon 公共实例仅适用于偶尔查询。

天气来自模型数据，页面将天气码转换为中文和图标，气温取整，风速换算为风级，降水显示近 15 分钟累计量。数据按 [CC BY 4.0](https://open-meteo.com/en/licence) 署名使用。[Open-Meteo 免费 API](https://open-meteo.com/en/terms) 仅供非商业使用，受调用额度限制。

## ☁️ 部署

沿用 Cloudflare Worker 和原有域名。Worker 只托管 `out/`，无需配置数据库、定时任务或密钥。首次使用时在仓库根目录安装 Wrangler 依赖。

```bash
npm --prefix server install
```

若部署到自己的账号，请先在 [server/wrangler.jsonc](server/wrangler.jsonc) 中替换自定义域名。登录 Cloudflare 后在仓库根目录执行发布命令。

```bash
npm run deploy
```

## 📄 许可证

本项目采用 MIT 许可证 - 详情请查看 [LICENSE](LICENSE) 文件。

## Surface Go / 长时间展示

默认开启「省电模式」，保留秒钟、日历和天气数据，关闭全屏天气动画与过渡效果，只保留数字变化时的一次性书写动画。点击右下角的设置按钮，可以关闭「显示秒数」，让时钟每分钟更新一次；所有设置都保存在当前浏览器中。

Surface Go 横屏（1280×853、1200×800 等）默认分成两屏；把“每屏内容”设为“紧凑”，1280×853 可以在一屏内显示全部内容。

- 每秒更新只发生在时钟组件；日历按本地午夜更新。
- 页面隐藏时停止时钟计时器、卸载天气动效并暂停天气轮询；回到前台立即校时。
- 普通模式仍支持动态天气，但只按需要加载对应渲染器，雨雪雾画布像素比限制为 1，并遵循系统「减少动态效果」。
- 页面可见时，当前天气每 15 分钟刷新，七天预报每 4 小时刷新。城市名旁显示上次成功获取当前天气的设备时间。回到前台时立即检查缓存，只补取过期的数据。
- 首次加载、切换位置或当地跨日时合并请求当前天气与七天预报。请求失败时自动重试两次，保留同一地点当天的旧数据并标记为缓存，之后继续按正常间隔刷新。

展示时请使用 `npm run build` 生成的 `out/` 静态站点，通过静态服务器或现有托管服务访问。此项目配置了 `output: 'export'`，无需在 Surface Go 上长期运行 `npm run dev`，也不使用 `next start`。

设备上的对比方法：使用同一浏览器、页面尺寸、屏幕亮度和供电条件，分别运行普通模式与省电模式 15–20 分钟，观察浏览器任务管理器中的 CPU、Windows 中的 GPU 占用及设备温度。再次关闭秒数可比较每分钟更新的效果。本地浏览器验证只能证明刷新与动画工作减少，不能代替 Surface Go 实测的瓦数或温降。
