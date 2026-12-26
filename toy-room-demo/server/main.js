// 正式运行用的入口，配置来自环境变量，见 deploy/toy-room.service。
import { createTokenVerifier } from './identity.js';
import { createRoomServer } from './server.js';

const { TOY_IDS, ALLOWED_ORIGINS, PORT = '8790', HOST = '127.0.0.1' } = process.env;
if (!TOY_IDS || !ALLOWED_ORIGINS) {
  console.error('请设置 TOY_IDS 和 ALLOWED_ORIGINS。只在本机试玩请用 npm run dev。');
  process.exit(1);
}

const server = createRoomServer({
  verifyToken: createTokenVerifier(TOY_IDS),
  allowedOrigins: ALLOWED_ORIGINS.split(',').map((origin) => origin.trim()),
});
console.log(`联机服务器已启动：${HOST}:${await server.listen(Number(PORT), HOST)}`);

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    await server.close();
    process.exit(0);
  });
}
