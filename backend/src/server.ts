import { createApp } from './api/app.js';
import { selectProvider } from './providers/select-provider.js';

const port = 3000;
const app = createApp(selectProvider(process.env.UEFA_DATA_MODE));

app.listen(port, '127.0.0.1', () => {
  console.log(`Backend listening on http://127.0.0.1:${port}`);
});
