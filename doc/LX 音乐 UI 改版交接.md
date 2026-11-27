# LX 音乐 UI 改版交接

交接日期为 2026-11-27。项目位于 `D:\code\lx`，基线提交为 `0669d1b`（v1.9.2）。交付源码包含 Android 玻璃效果、启动图、应用图标、导航和播放器改动。

本次改版以桌面的 `C:\Users\MijiHa\Desktop\app.html` 为视觉参考，使用 LX 音乐现有的 React Native 界面、真实数据和设置存储。

## 改动入口

| 模块 | 入口 | 接手要点 |
| --- | --- | --- |
| 首页导航 | [Vertical/Content.tsx](../src/screens/Home/Vertical/Content.tsx)、[BottomNav.tsx](../src/screens/Home/Vertical/BottomNav.tsx)、[Vertical/Main.tsx](../src/screens/Home/Vertical/Main.tsx) | 底栏顺序为排行榜、歌单、搜索、我的列表。点击与横滑共用现有导航状态。 |
| 侧边抽屉 | [DrawerNav.tsx](../src/screens/Home/Vertical/DrawerNav.tsx) | 提供设置入口、首选播放音质和定时停止播放。音质胶囊和设置页读写同一个 `player.playQuality`。 |
| 首页内容 | [排行榜](../src/screens/Home/Views/Leaderboard/Vertical/index.tsx)、[歌单列表](../src/screens/Home/Views/SongList/components/Songlist/ListItem.tsx)、[搜索栏](../src/screens/Home/Views/Search/HeaderBar/index.tsx)、[我的列表](../src/screens/Home/Views/Mylist/MusicList/ActiveList.tsx)、[歌单详情](../src/screens/SonglistDetail/Header.tsx) | 榜单页使用当前来源和榜单数据。歌单封面和标题共用一个入口。搜索栏固定高度，避免 Android 上被内部源选择器拉伸。 |
| 迷你播放器 | [PlayerBar/index.tsx](../src/components/player/PlayerBar/index.tsx) | 首页和歌单详情使用炭灰色播放器。进度条继续读取原有的拖动开关，键盘弹出时按原有设置处理播放器。 |
| 全屏播放 | [Vertical/index.tsx](../src/screens/PlayDetail/Vertical/index.tsx)、[ArcCover.tsx](../src/screens/PlayDetail/Vertical/components/ArcCover.tsx) | 耳机弧与圆形封面使用同一坐标系。拖动进度弧可定位播放进度，两侧按钮每次调整 5% 音量。 |
| 设置 | [Setting/index.tsx](../src/screens/Home/Views/Setting/index.tsx)、[Setting/Main.tsx](../src/screens/Home/Views/Setting/Main.tsx)、[通用设置组件](../src/screens/Home/Views/Setting/components) | 竖屏为横向可滚动分类，横屏为左侧分类。十个原有分类继续使用既有设置组件和保存逻辑，布尔选项使用原生开关。音源管理在基本设置，首选音质在播放设置。 |
| 主题 | [defaultSetting.ts](../src/config/defaultSetting.ts)、[createThemes.js](../src/theme/themes/createThemes.js) | 新增靛紫主题并作为常规新装默认主题。已有用户可从「设置 → 基本设置 → 主题 → 更多主题」选择靛紫。修改内置配色后执行 `npm run build:theme`，同步生成 `themes.ts`。 |

## Android 构建

本机使用 PowerShell 7、JDK 17 和 Android SDK，项目依赖以 `package-lock.json` 为准。Gradle 镜像脚本位于 `D:\tools\aliyun-init.gradle`，属于本机配置。离线命令需要已有的 Gradle 缓存。此前直连 Google Maven 时出现 TLS 握手失败，使用本机镜像配置和缓存后构建成功。

```powershell
$env:JAVA_HOME = 'D:/tools/jdk-17.0.21.1+2'
$env:ANDROID_HOME = 'D:/Android/sdk'
Set-Location 'D:/code/lx/android'
.\gradlew.bat :app:assembleRelease --offline --init-script 'D:/tools/aliyun-init.gradle' --console=plain
```

- [Android 通用 APK](../android/app/build/outputs/apk/release/lx-music-mobile-v1.9.2-universal.apk) 适用于本次产物包含的各 ABI，安装包约 29 MB，应用 ID 为 `cn.toside.music.mobile.lxui`，版本为 `1.9.2`。
- [x86_64 APK](../android/app/build/outputs/apk/release/lx-music-mobile-v1.9.2-x86_64.apk) 用于 Android 模拟器。已核对通用包和模拟器包的 JS bundle 一致。二者的 versionCode 不同，模拟器已有 x86_64 版时继续用同 ABI 的包覆盖安装。
- APK 和截图位于 Android 的构建输出目录。接手人只有源码时，按上述命令重新生成。签名凭据沿用现有发布环境管理。

## 验证和待办

- Android 14 模拟器验证了四个底部入口、在线榜单、歌单详情和搜索栏布局。查看 [排行榜截图](../android/app/build/outputs/ui-preview/charts.png) 与 [播放设置截图](../android/app/build/outputs/ui-preview/settings-playback.png)。
- 设置已验证分类横滑、横屏布局、主题切换、首选音质、记住播放进度开关和定时弹窗。定时到点停止播放仍待回归。
- 本地音频已验证导入、播放、打开全屏播放器、拖弧定位和音量调整。在线音频实播及手机真机行为仍待回归。
- 上述 Release 构建、ESLint 和模拟器回归对应前次改版记录。交付源码的全仓 `tsc --noEmit` 已通过。发布前请按当前提交重新构建并回归新增的 Android 玻璃效果、启动图和图标。iOS 构建和运行仍待验证。
