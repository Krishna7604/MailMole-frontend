import path from 'node:path';
import { fileURLToPath } from 'node:url';
import webpack from 'webpack';
import HtmlWebpackPlugin from 'html-webpack-plugin';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === 'production';

// MailMole frontend builds ONLY with webpack (`yarn dev` / `yarn build`).
//
// - Dev: `yarn dev` runs webpack-dev-server at http://localhost:5173 with HMR
//   and proxies /api + /socket.io → the Nest backend at http://localhost:3123
//   (all backend routes live under the /api prefix — see backend src/main.ts).
// - Prod: `yarn build` emits a single bundle.js (+ assets) into
//   ../mailmole-backend/public. The backend serves it at /bundle.js via
//   useStaticAssets(public); the SPA shell (backend views/index.ejs) loads it,
//   and nginx has a dedicated cached route for it (see backend nginx/default.conf).
//   Run the frontend build BEFORE `docker compose build app` — backend/public
//   is gitignored, so a fresh clone has no bundle until you build one.

export default {
  mode: isProd ? 'production' : 'development',
  entry: './src/main.tsx',
  output: {
    path: path.resolve(__dirname, '../mailmole-backend/public'),
    filename: 'bundle.js',
    chunkFilename: 'bundle.[name].js',
    assetModuleFilename: 'assets/[name][ext]',
    publicPath: '/',
    clean: true,
  },
  resolve: {
    extensions: ['.tsx', '.ts', '.jsx', '.js'],
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  module: {
    rules: [
      {
        test: /\.[jt]sx?$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: [
              ['@babel/preset-env', { targets: 'defaults' }],
              ['@babel/preset-react', { runtime: 'automatic' }],
              '@babel/preset-typescript',
            ],
          },
        },
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader', 'postcss-loader'],
      },
      {
        test: /\.(png|jpe?g|gif|svg|woff2?|eot|ttf)$/,
        type: 'asset/resource',
      },
    ],
  },
  plugins: [
    // Lets the API client be pointed at another origin at build time:
    // API_BASE_URL=https://api.example.com yarn build
    // Runtime window.__API_BASE__ (set by the backend EJS shell) wins when present.
    new webpack.DefinePlugin({
      'process.env.API_BASE_URL': JSON.stringify(process.env.API_BASE_URL ?? ''),
    }),
    // Dev only: emit the SPA shell (index.html) into the dev server's memory
    // so client-side routes (/, /login, /accounts/callback, /app/*) resolve
    // when opening :5173 directly. historyApiFallback rewrites them here.
    // Prod needs no shell file — the backend EJS (views/index.ejs) is it.
    ...(!isProd ? [new HtmlWebpackPlugin({ template: './index.html' })] : []),
  ],
  devServer: {
    port: 5173,
    host: '0.0.0.0',
    hot: true,
    historyApiFallback: true,
    // "ResizeObserver loop completed with undelivered notifications" is a harmless browser
    // notice (the mail iframe resizing while the thread panel closes), not a crash: keep it
    // off the error overlay. Real runtime errors still show.
    client: {
      overlay: {
        runtimeErrors: (error) => !/ResizeObserver loop/.test(error?.message ?? ''),
      },
    },
    // webpack-dev-server sends Cross-Origin-Resource-Policy: same-origin by
    // default, which makes Chromium BLOCK bundle.js when the page is served
    // from another origin (the backend EJS shell at :3123). The bundle must
    // be loadable cross-origin in dev — curl won't show this, only browsers.
    headers: { 'Cross-Origin-Resource-Policy': 'cross-origin' },
    static: {
      directory: path.resolve(__dirname, 'public'),
    },
    proxy: [
      {
        context: ['/api'],
        target: 'http://localhost:3123',
        changeOrigin: true,
      },
      {
        context: ['/socket.io'],
        target: 'http://localhost:3123',
        changeOrigin: true,
        ws: true,
      },
    ],
  },
  devtool: isProd ? 'source-map' : 'eval-cheap-module-source-map',
};
