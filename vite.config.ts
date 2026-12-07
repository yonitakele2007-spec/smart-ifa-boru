import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies unbundled static assets (styles, js, src/assets) into dist/
      // so root-relative URLs resolve cleanly in production builds.
      {
        name: 'copy-platform-static-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const copyTargets = [
            {src: path.resolve(__dirname, 'src/assets'), dest: path.resolve(distDir, 'src/assets')},
            {src: path.resolve(__dirname, 'styles'), dest: path.resolve(distDir, 'styles')},
            {src: path.resolve(__dirname, 'js'), dest: path.resolve(distDir, 'js')},
          ];
          for (const target of copyTargets) {
            if (fs.existsSync(distDir) && fs.existsSync(target.src)) {
              fs.cpSync(target.src, target.dest, {recursive: true, force: true});
            }
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          schoolManagement: path.resolve(__dirname, 'school management system.html'),
          studentStudy: path.resolve(__dirname, 'student study system.html'),
          superAdmin: path.resolve(__dirname, 'Super admin.html'),
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
