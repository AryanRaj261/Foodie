export const appConfig = () => {
  const parsedPort = Number(process.env.PORT ?? 4000);
  const port = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 4000;
  return {
    port,
    mode: process.env.NODE_ENV ?? "local-demo",
    corsOrigin: process.env.CORS_ORIGIN ?? true,
  };
};
