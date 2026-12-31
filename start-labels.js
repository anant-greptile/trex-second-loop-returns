import { once } from 'node:events';
import { labelPort, labelServer } from './labels.js';

const labels = labelServer();
try {
  labels.listen(labelPort, '127.0.0.1');
  await once(labels, 'listening');
} catch (error) {
  console.error(`Could not start the label service. ${error.message}`);
  process.exit(1);
}
console.log(`Label service ready at http://127.0.0.1:${labelPort}`);
