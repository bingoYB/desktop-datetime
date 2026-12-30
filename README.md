<p align="center">
  <img src="public/logo.png" width="120" alt="Desktop Datetime Logo">
</p>

# Desktop Datetime (桌面时钟天气)

![License](https://img.shields.io/badge/license-MIT-green)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=flat&logo=tailwind-css&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-v5-3178C6?style=flat&logo=typescript&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?style=flat&logo=cloudflare&logoColor=white)

把闲置的平板或显示器变成桌面时钟：时间、天气、农历月历、黄历与日月，都在一个随天色变化的界面里。

**[在线使用 → desktop-datetime.imbingo.top](https://desktop-datetime.imbingo.top/)**

![傍晚：数字里的天空随日落变色](docs/screenshot-dusk.png)

| 浅色主题 | 雨天动态背景 |
| --- | --- |
| ![浅色主题](docs/screenshot-light.png) | ![雨天动态背景](docs/screenshot-rain.png) |

<p align="center">
  <img src="docs/screenshot-settings.png" width="66%" alt="显示设置：选择内容、调整顺序并预览分屏">
  <img src="docs/screenshot-phone.png" width="19%" alt="手机竖屏">
</p>

## ✨ 功能特性

### 🕰️ 时钟与天色
- **天色时钟**: 巨型数字就是一扇窗，里面的天空颜色随太阳高度与当前天气变化，太阳或月亮也在其中移动。
- **实时时间**: 精确到秒，并显示时段与时辰；也可以隐藏秒数，每分钟更新一次。
- **统一配色**: 背景、文字与强调色都由当前天色推导，支持深色、浅色，或随日出日落自动切换。

### 🌤️ 天气
- **选择城市** 支持自动定位，也可以按名称搜索并记住手动选择的城市。
- **当前天气**: 温度、体感、湿度、风、降水、云量与气压。
- **七天预报**: 七天的高低温画在同一刻度上，一眼看出整周走势。
- **动态背景**: 实时渲染的雨、雪、雾、星空等背景（关闭省电模式后可用）。

### 📅 月历与黄历
- **月历**: 公历下方显示农历、节日或节气，并标出法定节假日的“休”与“班”。
- **黄历**: 干支、生肖、“宜”与“忌”、冲煞，以及距离下一个节气的天数。
- **日月**: 日出日落、昼长、太阳轨迹与月相；没有定位也未选择城市时按设备时区估算。

### 🎨 显示与操作
- **左右切屏**: 一屏放不下时自动分成多屏，可滑动、点击箭头或圆点、按键盘 ← → 切换。
- **自选内容**: 选择显示哪些内容并调整顺序，同时预览会分成几屏；“紧凑 / 标准 / 宽松”决定每屏放多少。
- **响应式布局**: 从 320px 手机（横竖屏）、Surface Go 到超宽与 4K 显示器，按可用空间而不是设备型号排版。
- **全屏**: 一键进入全屏；iPhone 可以添加到主屏幕，以全屏方式打开。

## 📖 使用说明

1. 允许定位可查看当地天气，也可以点击天气面板上的城市名或「选择城市」，在搜索结果中按地区选中城市。保存后，重新打开页面无需再授权定位。
   - 在「显示设置 → 天气城市」也能切换城市或恢复自动定位。
   - 天气、日出日落和天色跟随所选城市。时钟、月历和黄历保持设备日期与时间。
2. 点击右下角的设置按钮，选择显示内容、主题和每屏密度。设置保存在当前浏览器中。
3. 点击设置旁边的全屏按钮，隐藏浏览器界面。iPhone 的 Safari 不支持网页全屏，请点「分享 → 添加到主屏幕」，再从主屏幕图标打开。

支持 iOS 15.4 及以上的 Safari（包括 iPhone 7），以及近两年的 Chrome、Edge 和 Firefox。

### 长时间展示

默认开启「省电模式」：保留秒钟、日历和天气数据，关闭天气动效与过渡动画，只保留数字变化时的一次性书写动画。想更省电，可以再关闭「显示秒数」。

- 每秒更新只发生在时钟的秒数上；日历在本地午夜更新。
- 页面隐藏时停止计时、卸载天气动效并暂停天气轮询；回到前台立即校时。
- 关闭省电模式后，只加载当前天气需要的渲染器，并遵循系统的「减少动态效果」设置。
- 页面可见时，当前天气每 15 分钟刷新，七天预报每 4 小时刷新。城市名旁显示上次成功获取当前天气的设备时间。回到前台时立即检查缓存，只补取过期的数据。
- 首次加载、切换位置或当地跨日时合并请求当前天气与七天预报。请求失败时自动重试两次，保留同一地点当天的旧数据并标记为缓存，之后继续按正常间隔刷新。

Surface Go 横屏（1280×853、1200×800 等）默认分成两屏；把「每屏内容」设为「紧凑」，可以在一屏内显示全部内容。

<details>
<summary>在设备上对比功耗</summary>

使用同一浏览器、页面尺寸、屏幕亮度和供电条件，分别运行普通模式与省电模式 15–20 分钟，观察浏览器任务管理器中的 CPU、Windows 中的 GPU 占用及设备温度。再次关闭秒数，可以比较每分钟更新的效果。

本地浏览器验证只能证明刷新与动画工作减少，不能代替 Surface Go 实测的瓦数或温降。

</details>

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

### 预览天气与时刻

- `/weather-preview`：用模拟天气显示完整界面，例如 `/weather-preview?scene=rain&minute=1024`。

  | 参数 | 说明 |
  | --- | --- |
  | `scene` | `sunny`、`clearNight`、`partlyCloudy`、`cloudy`、`rain`、`snow`、`thunder`、`fog`、`wind` |
  | `minute` | 当天的第几分钟，0–1439 |
  | `date` | 日期，例如 `2026-02-17` |
  | `bare` | 隐藏调试控件 |

- `/weather-demo`：单独查看各种动态背景。

## 🌦️ 数据来源与隐私

| 功能 | 数据来源 | 发送的数据 |
| --- | --- | --- |
| 当前天气与七天预报 | [Open-Meteo Forecast](https://open-meteo.com/en/docs) | 经纬度，保留两位小数 |
| 手动搜索城市 | [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api) 和 [GeoNames](https://www.geonames.org/) | 搜索词 |
| 自动定位后的地名 | [Photon](https://github.com/komoot/photon) 和 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) | 经纬度，保留两位小数 |
| 农历、节气、宜忌、调休、日月 | 浏览器本地计算 | 无 |

城市选择、最近的天气和自动定位地名保存在当前浏览器的 `localStorage`。自动定位依赖浏览器权限，需要 HTTPS 或 localhost。相同坐标优先使用已缓存的地名，天气刷新时不重复反查。地名查询失败时显示「当前位置」，不影响天气。Photon 公共实例仅适用于偶尔查询。

天气来自模型数据，页面将天气码转换为中文和图标，气温取整，风速换算为风级，降水显示近 15 分钟累计量。数据按 [CC BY 4.0](https://open-meteo.com/en/licence) 署名使用。[Open-Meteo 免费 API](https://open-meteo.com/en/terms) 仅供非商业使用，受调用额度限制。

## 🧩 项目结构

| 目录 | 内容 |
| --- | --- |
| `app/` | 页面入口与全局样式 |
| `components/` | 主界面、设置、城市选择与天气动效 |
| `hooks/` | 时钟、天气、日历、天色与显示设置等状态 |
| `lib/` | 分屏排版、天色与日月计算、农历、数字字形 |
| `service/` | 浏览器端天气和城市查询、数据转换与测试 |
| `server/` | 仅保留 Wrangler 依赖与 Worker 静态资源部署配置 |
| `functions/` | 仅供旧的 Cloudflare Pages 地址跳转到新域名 |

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

本项目采用 [MIT 许可证](https://opensource.org/license/mit)。`assets/fonts/` 中的字体采用 SIL Open Font License 1.1，详情见[字体说明](assets/fonts/README.md)。
