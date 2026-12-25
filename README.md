# FrameMap · 上线清单

## 登录授权（站主操作，先验预览）

- [ ] 在 ShipSite 打开 FrameMap → 设置，查看 Google 登录接入方式。当前免费版无需登录，保持关闭。若使用平台统一登录，只通过平台授权并按提示确认账号；桥接凭据由平台管理，不自行替换。下列 Google 客户端步骤仅用于项目独立接入，不能作为平台桥接的回调配置。
- [ ] 独立接入时，打开 [Google Cloud 控制台](https://console.cloud.google.com/auth/clients) → 选择本项目 → Google Auth Platform → 品牌，填写应用名和支持邮箱；受众选外部，测试阶段添加测试账号。数据访问仅选 openid、email、profile。客户端 → 创建客户端 → Web 应用。
- [ ] 在“已获授权的重定向 URI”按实际访问地址添加对应整行，不加尾斜杠、参数或 #projects。预览与正式用不同客户端，正式待批准再配置。

预览（直接打开预览 Worker 时）：

`https://photowalllayout-preview.wanglilong616.workers.dev/api/auth/google/callback`

预览（使用项目预览域名时）：

`https://prj-3db56186-2c3-photowalllayout.shipsite-preview.dev/api/auth/google/callback`

正式（仅批准上线后）：

`https://framemap.online/api/auth/google/callback`

- [ ] 保存客户端。只在 ShipSite → FrameMap → 设置中的安全密钥输入框，核对环境后分别填入 GOOGLE_CLIENT_ID（客户端 ID）及 GOOGLE_CLIENT_SECRET（客户端密钥）。没有对应安全输入框时停止，请平台开通，不在聊天、截图、仓库或公开变量中发送密钥。
- [ ] 验证：在预览地址打开 `/api/auth/config`，应返回 HTTP 200；未连接时 sign_in_ready 为 false，连接后应为 true。平台开放登录入口后，在独立浏览器窗口用测试账号授权，确认返回原站且显示本人身份。进入 My Projects 主动保存，在另一浏览器同账号恢复，换账号确认不可见，切回原账号删除，退出后刷新确认不可再访问。出现 redirect_uri_mismatch 时核对浏览器实际来源及回调完整拼写。预览通过不代表正式发布。
