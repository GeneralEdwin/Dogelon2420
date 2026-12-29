import {defineConfig} from 'vite';
import {viteSingleFile} from 'vite-plugin-singlefile';
export default defineConfig(({command})=>({base:'./',server:{proxy:{'/api':'http://localhost:8787'}},plugins:command==='build'?[viteSingleFile()]:[],assetsInclude:['**/*.glb'],
 build:{target:'es2022',assetsInlineLimit:1e8,chunkSizeWarningLimit:3e4,cssCodeSplit:false}}));
