import { checkConfig } from 'dfd-llm';

for (const directory of process.argv.slice(2)) {
  await checkConfig(directory);
}
