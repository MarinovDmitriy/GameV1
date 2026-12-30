import readline from 'node:readline/promises';
import { PROVIDERS, loadConfig, saveConfig } from './config.js';
import { AiError, chat, listModels } from './ai.js';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = async (q, def = '') => (await rl.question(def ? `${q} [${def}]: ` : `${q}: `)).trim() || def;

const config = loadConfig();
console.log('Какая нейросеть?');
for (const [n, p] of Object.entries(PROVIDERS)) console.log(`  ${n} - ${p.name}`);
console.log('  4 - другая (OpenAI-совместимая)');
const provider = PROVIDERS[await ask('Номер', '1')];
config.baseUrl = provider?.baseUrl ?? (await ask('Адрес API (заканчивается обычно на /v1)'));
config.apiKey = await ask('Вставь API-ключ и нажми Enter');
config.model = provider?.model ?? '';

try {
  const models = await listModels(config);
  console.log('\nДоступные модели:\n  ' + models.slice(0, 60).join('\n  '));
  if (!models.includes(config.model)) console.log(`\nМодели "${config.model}" в списке нет, лучше выбери из списка.`);
} catch (e) {
  console.log('Не удалось получить список моделей:', e.message);
}
config.model = await ask('\nМодель', config.model);
saveConfig(config);

try {
  const reply = await chat(config, [{ role: 'user', content: 'Ответь одним словом: привет' }]);
  console.log('\nРаботает! ИИ ответил:', reply.content);
  console.log('Теперь запусти: npm start');
} catch (e) {
  if (!(e instanceof AiError)) throw e;
  console.log('\nНе получилось:', e.message, '\nНастройки сохранены, можно запустить npm run setup ещё раз.');
}
rl.close();
