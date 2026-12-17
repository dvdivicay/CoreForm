import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
export default defineConfig({plugins:[react(),tailwind()],server:{strictPort:true,watch:{ignored:['**/src-tauri/**','**/references/**','**/.localtools/**']},fs:{deny:['**/references/**','**/.localtools/**','**/.git/**','**/.env*','**/*.sqlite*','**/*.xlsx']}}})
