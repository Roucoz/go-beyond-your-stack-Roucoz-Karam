import { createApp } from './app.js';
import { config } from './config.js';

const app = createApp();

app.listen(config.port, () => {
  console.log(`Learning path service listening on http://localhost:${config.port}`);
  console.log(
    config.llm.apiKey
      ? `LLM agent enabled (model: ${config.llm.model})`
      : 'LLM agent not configured (OPENAI_API_KEY unset); paths will use the skill-graph fallback',
  );
});
