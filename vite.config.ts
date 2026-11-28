import { defineConfig } from 'vite';
import { pageText } from './src/ui/strings';
import metadata from './package.json';

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'spanish-interface',
      transformIndexHtml(html) {
        return html.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
          if (!Object.hasOwn(pageText, key))
            throw new Error('Texto de interfaz desconocido: ' + key);
          return pageText[key as keyof typeof pageText];
        });
      },
    },
  ],
  define: { __APP_VERSION__: JSON.stringify(metadata.version) },
});
