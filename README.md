# MathLab · 数学实验室

供高中生复习的人教 A 版数学学习工具，按广西新高考学习场景组织。包含 14 个单元、14 个交互实验和 28 道原创练习，每个单元都有前置关系、公式条件、分步例题与易错点。

在知识地图打开课程，调节实验参数观察变化；进入训练中心按单元或难度做题。错题会自动保存，可重做或标记掌握。收藏、进度和答题记录保存在当前浏览器或 Android 应用内。需要换设备时，在“设置与备份”中导出并恢复 JSON 文件。

## Web 与 PWA

需要 Node.js 22.12+，推荐 Node 24。

```sh
npm ci
npm test
npm run dev
npm run build
npm run preview
```

生产静态文件在 `dist/`，支持根目录与带尾斜杠的部署子路径。PWA 需要 HTTPS 或 localhost。联网首次打开并缓存完成后，可离线刷新。安卓及电脑浏览器可用浏览器菜单安装，iPad/iPhone 可在 Safari 的分享菜单中选择“添加到主屏幕”。开发服务器没有离线缓存，离线验收用生产构建。

## Android

Android 应用内置整套课程与前端资源，可离线打开。仓库的 `artifacts/` 目录提供可安装的调试签名 APK。系统版本要求 Android 6.0（API 23）或以上。签名仅用于此交付，重新生成的 debug APK 可能使用不同的签名；在卸载旧包前请先导出备份。

自建 APK 需要 JDK 21、Android SDK Platform 35、Build Tools 35 和可用的 Android SDK 环境变量。

```sh
npm ci
npm run android:sync
cd android
./gradlew :app:assembleDebug
```

输出为 `android/app/build/outputs/apk/debug/app-debug.apk`。通过 Android 系统文件管理器安装，或用 `adb install app-debug.apk` 安装到测试设备。Windows 上用 `gradlew.bat`。

## 测试

```sh
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

已有 Chromium 时可用 `PLAYWRIGHT_CHROMIUM_EXECUTABLE` 指定其执行路径。浏览器测试会在本机 4173 端口启动静态测试服务器。覆盖范围和实测结果见 [TEST_REPORT.md](TEST_REPORT.md)，产物及限制见 [STATUS.md](STATUS.md)。
