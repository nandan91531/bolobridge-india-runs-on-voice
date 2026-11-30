import { createExpressApp } from '../server/index.js';

const { app } = createExpressApp({ serverless: true });

export default app;
