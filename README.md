# QQ 农场 Code 抓取（Egern 模块）

用于拦截 QQ 经典农场登录连接请求并提取 `code` 参数，支持本地系统通知、脚本日志输出以及可选的 Webhook 推送。

## 模块订阅链接

在 Egern 中直接添加以下模块 URL：

```text
https://raw.githubusercontent.com/EdwardRegal/qq-farm-egern/main/qq_farm_code.yaml
```

## 使用说明

1. 在 Egern 中开启 **MITM**，并安装且在 iOS 系统设置中信任根证书。
2. 通过上方链接导入本模块并启用。
3. 打开 QQ 经典农场小程序触发登录请求，即可通过系统通知或 Egern 脚本日志获取 `code`。
4. 如需自动推送到自建服务，可在模块配置的 `env.WEBHOOK_URL` 中填写目标接收地址。
