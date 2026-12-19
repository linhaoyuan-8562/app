# MathLab v1.0 测试报告

在 Codex Cloud Linux 上，以仓库初始提交 `96011fe` 为基线完成及验证。使用 Node.js 24.22.3、npm 11.19.1、系统 Chromium、Temurin JDK 21、Capacitor 7.6.11、Android Gradle Plugin 8.7.2、Gradle 8.11.1 和 Android SDK 35。

| 验收项 | 命令或环境 | 实测结果 |
|---|---|---|
| 干净安装 | `npm ci` | 成功。npm 提示 esbuild 的安装脚本需要额外审核设置。平台二进制可用，Vite 构建通过。 |
| 数学与状态 | `npm test` | 19 项通过。遍历 14 个实验的默认值、参数两端、非数值和教学边界；覆盖实根、投影、模拟、小数容差、数据格式和备份迁移。核对所有题目的正确选项或数值以及分步解析。 |
| 生产构建 | `npm run build` | TypeScript 检查、Vite 打包及版本化离线清单生成均通过。 |
| 响应式与输入 | `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:browser` | 7 项通过。桌面 1280×800、Pad 竖屏 800×1280、Pad 横屏 1180×820、手机 390×844 均验证了 14 个 Canvas 图像、参数调整、重置与页面横向溢出。桌面用键盘，Pad 和手机用浏览器发送触控拖动。 |
| 学习流程 | 同一 Chromium 套件 | 验证搜索、收藏与学完标记、答案提交与解析、错题筛选及重做、已掌握标记、重启持久化。 |
| 备份与显示 | 同一 Chromium 套件 | 验证 JSON 下载、非法导入反馈、清空确认、恢复往返、深浅配色及模糊效果变更。 |
| 离线及缓存升级 | 同一 Chromium 套件 | 在生产子路径中校验 manifest 及两种尺寸图标。断网重载后实测课程、滑块与答题。上线升级后检查新缓存启用、旧缓存移除，再次断网重载。 |
| Android | `npm run android:sync`、`./gradlew :app:assembleDebug`、`zipalign -c -P 16 4`、`apksigner verify`、`aapt dump badging` | 实际构建成功。包名 `io.github.linhaoyuan8562.mathlab`、版本 1.0.0、最低 API 23、目标 API 35。APK 内 9 个生产资源与 `dist/` 文件逐字节一致，签名和 APK 对齐校验通过。完整文件校验码见 `artifacts/`。 |

数学内容使用原创例题和练习。生成近似坐标的实验将结果显示至最多三位小数，数值题接受绝对或相对 10⁻⁶ 容差。

浏览器测试使用桌面 Chromium 和触控模拟。Android 真机安装、原生分享和 iPad Safari 真机安装仍需设备实测。

已尝试启动官方 Android 30 模拟器，包括配置较小的数据分区及清理可重建的构建缓存。模拟器初始化仍要求约 7.4 GB 可用空间，本环境约剩 2.2 GB，因此未能运行原生安装、启动和分享流程。
