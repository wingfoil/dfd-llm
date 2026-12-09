import { checkConfig } from 'dfd-llm';
import { recordedVersionTransport } from './version-transport.js';

for (const directory of process.argv.slice(2)) {
  await checkConfig(directory, { transport: recordedVersionTransport });
}
