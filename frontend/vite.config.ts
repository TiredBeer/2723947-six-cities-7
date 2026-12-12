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
        onwarn(warning, warn) {
          if (warning.code === 'MODULE_LEVEL_DIRECTIVE' && warning.id?.includes('/node_modules/') &&
            warning.message.includes('"use client"')) {
            return;
          }
          warn(warning);
        },
        output: {manualChunks: {'map': ['leaflet']}},
      },
    },
  };
});
