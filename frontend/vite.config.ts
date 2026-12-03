import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const environment = loadEnv(mode, process.cwd(), '');
  const port = Number(environment.PORT) || 3001;
  return {
    server: {port, strictPort: true},
    preview: {port, strictPort: true},
    build: {
      outDir: 'build',
      rollupOptions: {
        output: {manualChunks: {'map': ['leaflet']}},
      },
    },
  };
});
