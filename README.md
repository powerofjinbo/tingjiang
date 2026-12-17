# 听讲

在 Mac 上输入中文，选择日常讲解、引导提问或重点强调，离线生成语音。支持修改读音、调整语速，保存 WAV 和带插画动作的 MOV。

**[下载 Mac 离线包](https://github.com/powerofjinbo/tingjiang/releases/download/v1.0.0/Tingjiang-Mac-v1.0.0.zip)**　·　[版本说明](https://github.com/powerofjinbo/tingjiang/releases/tag/v1.0.0)　·　[使用说明](使用说明.txt)

## 在 Mac 上使用

1. 登录有仓库访问权限的 GitHub 账号，下载上面的 ZIP 并解压。
2. 用较新的 Safari 或 Chrome 打开「听讲-老师声音模拟器.html」。网页自带模型，无需安装依赖。
3. 输入文字，点「生成语音」或按 ⌘ + 回车。点「同句对比」可以对照录屏和合成音色。
4. 在「本次记录」里试听不同结果。关闭网页前请保存喜欢的版本。

录屏里，讲师常在揭晓人名前略作停顿。想模仿这种节奏，可以在问题和答案之间留一个空行。

## 隐私与许可

请保持仓库和发行包私密。离线包含个人声音参考、录屏节选和动作轨迹，仅限本人授权范围内的非商业使用。分享生成内容时请标注 AI 合成。插画动作、口型和字幕按语音节奏估算。

[ZipVoice 预训练模型](https://huggingface.co/k2-fsa/ZipVoice#4-license)采用 CC BY-NC 许可。详见[组件来源](app/notice.txt)和[第三方许可](licenses/)。

## 修改和构建

Git 历史保存页面、推理逻辑、动画、导出代码、浏览器依赖和词典。个人素材和模型保留在私有 Release 的离线包中。完整录屏、训练试验和本地环境未上传。

开发时用 Python 3.9 或更高版本运行以下命令。已经下载离线包时可直接运行第二行，传入本地 ZIP 路径。

~~~sh
gh release download v1.0.0 --pattern 'Tingjiang-Mac-v1.0.0.zip'
python3 build.py Tingjiang-Mac-v1.0.0.zip
~~~

构建脚本只用 Python 标准库。它校验 v1.0.0 的原始 HTML，从中读取 JSON 素材及模型数据，再用当前源码生成 `dist/听讲-老师声音模拟器.html`。也可将解压后的原始 HTML 传给脚本。请保留原始发行包作为构建输入。

| 文件 | 用途 |
| --- | --- |
| `app/frontend.js` | 中文读音、数字和分段 |
| `app/engine.js`、`app/worker.js`、`app/sound.js` | 本机推理、音频处理和 WAV 导出 |
| `app/stage.js`、`app/movie.js` | 动作、字幕和 MOV 导出 |
| `app/shell.html`、`app/screen.css`、`app/view.js` | 页面和交互 |

v1.0.0 原始 HTML 的 SHA-256 为 `bc0ebcf987fae7ced109565ac65fdec0ab7a23d98070e57f31992e4e65e7a7f9`。已在 Linux 的 Chromium 和 WebKit 引擎中验证离线合成和导出，未在实体 Mac 上测试。
