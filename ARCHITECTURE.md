# 工程设计
React + TypeScript + Vite，使用分层组件、纯数学函数、内容数据与持久层。Canvas 2D 负责数学绘图，按设备像素比缩放并限制高开销绘制；可使用 KaTeX 离线资源。按需使用 math.js，禁止 eval 不可信表达式。源码建议分为 components、lessons/data、math、storage、views。各课程使用共享的知识 ID、题目 ID、实验 ID；题目/公式独立验证。绘图需考虑定义域、断点、端点、无效参数、极限/渐近线，避免连接间断处。
持久化 localStorage 或 IndexedDB（版本字段、校验和迁移、错误反馈），仅本地学习数据；导出 JSON，恢复前校验，不覆盖非本应用数据。PWA manifest、图标、service worker 做版本缓存且处理更新，使用相对 base 适配子路径。开发服务 npm run dev，生产 npm run build、npm run preview。依赖锁定在 package-lock，禁止未经授权调用外部付费 API。无后端及数据库服务器。
Android Capacitor 后续接入：webDir=dist；如环境支持则 build 后用 Capacitor 添加 Android、同步、Gradle 构建，记录真实版本和 APK；没有 SDK 或签名条件不可声称已打包。
GitHub Actions 可配置仅测试和构建，不自动发布公开站点。维护 STATUS.md，所有已完成项需对应真实源码及测试。
