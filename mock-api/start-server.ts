import seed from './seed.json';
import { createApiServer } from './server';

const port = Number(process.env['PORT'] ?? 3001);

createApiServer(seed, { logger: true })
  .listen(port, () => console.log(`Mock API: http://localhost:${port}`))
  .on('error', (error) => {
    console.error(`Mock API could not start: ${error.message}`);
    process.exitCode = 1;
  });
