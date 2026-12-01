# 校园综合服务平台 · 后端（演示）

零第三方依赖的 Node.js 原生 `http` 服务，数据保存在内存中，**仅供本地联调 / 实训演示**。线上静态站点默认使用前端内置 Mock（`src/mock/browserMock.js`），不依赖本服务。

## 启动

```bash
npm start          # 默认 8080
# 或
PORT=8080 node server.js
npm run check      # 仅做语法检查 node --check server.js
```

演示账号（密码均为 `123456`）：`2021001`（学生）、`2021002`（学生）、`admin`（管理员）。

## 环境变量

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PORT` | `8080` | 监听端口 |
| `TOKEN_SECRET` | 内置演示密钥 | HMAC 签名密钥，**生产必须通过环境变量设置随机长字符串** |
| `CORS_ORIGIN` | `*` | 允许来源；生产建议逗号分隔精确白名单，如 `https://example.com,https://www.example.com` |
| `MAX_BODY_BYTES` | `1048576`（1MB） | 请求体大小上限，超限返回 413 |
| `PASSWORD_SALT` | 内置演示盐 | 仅用于兼容旧版 MD5 种子数据，生产应更换 |

## 已实现的安全措施

- **Token**：HMAC-SHA256 签名 + 24h 过期，签名比较使用 `crypto.timingSafeEqual` 防时序攻击。
- **登录防爆破**：同一「学号 + 来源 IP」连续失败 5 次锁定 15 分钟，成功后清零。
- **密码存储**：新密码使用 Node 内置 `crypto.scrypt`（每用户随机盐）；旧版加盐 MD5 种子在首次登录成功后**透明升级**为 scrypt。
- **请求体限制**：超过 `MAX_BODY_BYTES` 返回 413 并销毁连接；非法 JSON 返回 400。
- **安全响应头**：`X-Content-Type-Options`、`X-Frame-Options: DENY`、`Referrer-Policy`、`X-XSS-Protection`、收紧的 `Content-Security-Policy`。
- **CORS 白名单**：配置 `CORS_ORIGIN` 后仅回显命中的 Origin，未命中不返回 `Access-Control-Allow-Origin`。
- **统一错误兜底**：路由处理异常返回通用 500，不向客户端回传堆栈。

## 生产化差距（部署前需补齐）

- 内存数据重启即丢，需替换为数据库并做字段映射 / 迁移。
- 登录频控为单实例内存态，多实例需 Redis 等共享存储；建议再加全局限流与验证码。
- 需在反向代理（Nginx / 网关）层启用 HTTPS、安全响应头与速率限制。
- 密码哈希可进一步升级为 bcrypt / argon2（scrypt 已满足零依赖演示需求）。
- 补充操作审计日志、敏感操作二次确认与 CSRF 防护（Bearer Token 方案下 CSRF 风险较低）。
